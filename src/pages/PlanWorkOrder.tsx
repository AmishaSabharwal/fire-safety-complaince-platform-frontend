import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getWorkOrder, listWorkOrderDefects, generateWorkOrderPlanTasksAi, type WorkOrderDefect } from "@/services/workOrders";
import { getAsset, type AssetDetail } from "@/services/assets";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Hash,
  Image as ImageIcon,
  Info,
  Package,
  Users,
} from "lucide-react";

type PlannedAsset = {
  id: string;
  name: string;
  status: "DEFECTIVE";
  defects: number;
  defectItems: WorkOrderDefect[];
  tasksByDefectId: Record<string, string>;
  imageUrl: string | null;
};

type PlanData = {
  assetsByFloorId: Record<string, PlannedAsset[]>;
};

function buildDefectDetail(defects: WorkOrderDefect[]) {
  const lines = (defects || [])
    .map((d) => d?.description)
    .filter(Boolean)
    .slice(0, 4);
  if (lines.length === 0) return "No defect detail available.";
  return lines.join(" ");
}

function buildTasksText(defects: WorkOrderDefect[]) {
  const notes = (defects || [])
    .map((d) => d?.notes)
    .filter(Boolean)
    .slice(0, 2);
  if (notes.length > 0) return notes.join(" ");
  return "Review defect image, create tasks, and assign the team before scheduling.";
}

function buildTasks(defects: WorkOrderDefect[]) {
  const list = (defects || [])
    .map((d) => {
      const component = (d?.component || "").trim();
      const description = (d?.description || "").trim();
      const label = component || "Defect";
      if (!description) return `Rectify ${label}`;
      return `Rectify ${label}: ${description}`;
    })
    .filter(Boolean);

  return list.length > 0 ? list : [buildTasksText(defects)];
}

export default function PlanWorkOrder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workOrderId = searchParams.get("workOrderId") || "";

  const [expandedAssetIds, setExpandedAssetIds] = useState<Set<string>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeAssetId, setActiveAssetId] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const { data: wo } = useQuery({
    queryKey: ["plan-work-order", workOrderId, "work-order"],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const { data: planData, isLoading: planLoading } = useQuery<PlanData>({
    queryKey: ["plan-work-order", workOrderId, "plan-data"],
    queryFn: async () => {
      const defects = await listWorkOrderDefects(workOrderId);
      let aiTasksByDefectId: Record<string, string> = {};
      try {
        const aiTasks = await generateWorkOrderPlanTasksAi(workOrderId, { defect_ids: (defects || []).map((d) => String(d.id)) });
        aiTasksByDefectId = (aiTasks || []).reduce<Record<string, string>>((acc, t) => {
          if (t?.defect_id && t?.task) acc[String(t.defect_id)] = String(t.task);
          return acc;
        }, {});
      } catch {
        aiTasksByDefectId = {};
      }

      const defectsByAssetId: Record<string, WorkOrderDefect[]> = {};
      for (const defect of defects || []) {
        const assetId = defect.asset ? String(defect.asset) : "";
        if (!assetId) continue;
        if (!defectsByAssetId[assetId]) defectsByAssetId[assetId] = [];
        defectsByAssetId[assetId].push(defect);
      }

      const assetIds = Object.keys(defectsByAssetId);
      const assets = await Promise.all(
        assetIds.map(async (id) => {
          try {
            return await getAsset(id);
          } catch {
            return null;
          }
        })
      );

      const assetsByFloorId: Record<string, PlannedAsset[]> = {};
      for (const asset of assets.filter(Boolean) as AssetDetail[]) {
        const assetId = String(asset.id);
        const defectsForAsset = defectsByAssetId[assetId] || [];

        const floorId = asset.floor ? String(asset.floor) : "unknown";
        if (!assetsByFloorId[floorId]) assetsByFloorId[floorId] = [];

        // Use the defect evidence photo from the survey/checklist submission only.
        // Do not fall back to asset image as it can appear like a defect photo.
        const evidenceUrl = defectsForAsset.find((d) => d.before_photo_url)?.before_photo_url || null;

        const tasksByDefectId = defectsForAsset.reduce<Record<string, string>>((acc, d) => {
          const task = aiTasksByDefectId[String(d.id)];
          if (task) acc[String(d.id)] = task;
          return acc;
        }, {});

        assetsByFloorId[floorId].push({
          id: asset.asset_reference || assetId,
          name: asset.name || "Asset",
          status: "DEFECTIVE",
          defects: defectsForAsset.length,
          defectItems: defectsForAsset,
          tasksByDefectId,
          imageUrl: evidenceUrl,
        });
      }

      return { assetsByFloorId };
    },
    enabled: !!workOrderId,
    retry: 1,
  });

  const defectAssets = useMemo(() => {
    const assetsByFloorId = planData?.assetsByFloorId || {};
    const list = Object.values(assetsByFloorId).flat();
    return list.filter((a) => a.defects > 0);
  }, [planData?.assetsByFloorId]);

  useEffect(() => {
    if (!activeAssetId && defectAssets.length) setActiveAssetId(defectAssets[0].id);
  }, [activeAssetId, defectAssets]);

  useEffect(() => {
    if (!defectAssets.length) return;
    setExpandedAssetIds((current) => {
      const next = new Set(current);
      for (const asset of defectAssets) next.add(asset.id);
      return next;
    });
  }, [defectAssets]);

  const activeAssetLabel = defectAssets.find((a) => a.id === activeAssetId)?.id || "Select asset";
  const hasAssignedTeam = Boolean((wo as any)?.team || (wo as any)?.assigned_to);
  const showAssignArrow = defectAssets.length > 0 && hasAssignedTeam;

  const toggleExpand = (id: string) => {
    setExpandedAssetIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 p-6 font-sans">
        <div className="mb-6">
          <div className="flex items-start gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                if (workOrderId) navigate(`/work-orders/${workOrderId}`);
                else navigate(-1);
              }}
              aria-label="Back to Work Order Summary"
              className="mt-0.5"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-gray-900" />
                <h1 className="text-[22px] font-bold text-gray-900 leading-tight">Plan Work Order</h1>
              </div>
              <p className="text-sm text-gray-500">
                Review defects and tasks before assigning and scheduling.
              </p>
            </div>
          </div>
        </div>

        {/* Mobile: Assets toggle bar */}
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Assets with Defects</span>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            {activeAssetLabel}
            <svg
              className={`w-3 h-3 transition-transform duration-200 ${sidebarOpen ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Mobile: Collapsible asset selector */}
        {sidebarOpen && (
          <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex flex-col gap-2 z-10 shadow-sm">
            {defectAssets.map((asset) => (
              <button
                key={asset.id}
                onClick={() => {
                  setActiveAssetId(asset.id);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  activeAssetId === asset.id
                    ? "bg-blue-50 border-blue-400 ring-1 ring-blue-200"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-800">{asset.id}</div>
                      <div className="text-xs text-gray-400">{asset.name}</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-100 text-red-500">{asset.defects} DEFECTS</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-600">
                      {Math.max(Object.keys(asset.tasksByDefectId || {}).length, asset.defects)} TASKS
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {!workOrderId ? (
          <div className="bg-white border border-gray-200 rounded-lg p-8 text-sm text-gray-600 shadow-sm">
            Missing work order context. Open this page from a Work Order and click “Plan Work Order”.
          </div>
        ) : null}

        {/* Layout: keep the summary card above so defect cards can use full width */}
        <div className="space-y-6">
          <aside className="w-full">
            <div className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-900 rounded-lg flex items-center justify-center text-white shadow-sm">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black tracking-tight uppercase text-gray-900">
                      {wo?.work_order_number || (workOrderId ? `WO-${workOrderId}` : "WORK ORDER")}
                    </div>
                    <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                      {wo?.building_name || "—"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <section className="min-w-0 w-full">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2 min-w-0">
                <Package className="h-5 w-5 text-gray-900 shrink-0" />
                <div className="text-lg font-bold text-gray-900 tracking-tight truncate">
                  Assets with defects
                </div>
                <span className="text-[11px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md ml-2 font-bold uppercase tracking-tight shrink-0">
                  {defectAssets.length} Assets Listed
                </span>
              </div>

              <Button
                size={showAssignArrow ? "icon" : "default"}
                aria-label={showAssignArrow ? "View assigned team" : undefined}
                className={showAssignArrow ? "h-10 w-10 rounded-xl shadow-xl shadow-gray-200 bg-gray-900 hover:bg-gray-800" : "gap-2 rounded-xl px-5 py-2.5 font-bold text-xs shadow-xl shadow-gray-200 bg-gray-900 hover:bg-gray-800"}
                onClick={() => {
                  if (!workOrderId) return;
                  navigate(`/work-orders/${workOrderId}/assign-team`);
                }}
              >
                {showAssignArrow ? (
                  <ArrowRight className="h-5 w-5" />
                ) : (
                  <>
                    <Users className="h-4 w-4" />
                    ASSIGN TEAM
                  </>
                )}
              </Button>
            </div>

            {planLoading ? (
              <div className="bg-white border border-gray-200 rounded-lg p-10 text-center text-sm text-gray-500 shadow-sm">
                Loading work order plan…
              </div>
            ) : defectAssets.length > 0 ? (
              <div className="space-y-3">
                {defectAssets.map((asset) => {
                  const isExpanded = expandedAssetIds.has(asset.id);
                  return (
                    <div
                      key={asset.id}
                      className={[
                        "bg-white border rounded-lg overflow-hidden shadow-sm transition-all duration-200",
                        isExpanded
                          ? "border-gray-900 shadow-md ring-1 ring-gray-100"
                          : "border-gray-200 hover:border-gray-300",
                      ].join(" ")}
                    >
                      <div className="p-4 flex items-center gap-6">
                        <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                          <Camera className="h-5 w-5 text-red-500" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="text-[15px] font-bold text-gray-900 tracking-tight">{asset.id}</div>
                          <div className="text-[13px] text-gray-500 font-medium truncate">{asset.name}</div>
                        </div>

                        <div className="flex items-center gap-10 text-center">
                          <div className="hidden sm:block">
                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                              Status
                            </span>
                            <span className="text-[10px] font-black tracking-tight text-black bg-gray-100 px-2 py-0.5 rounded border border-gray-200 uppercase">
                              {asset.status}
                            </span>
                          </div>

                          <div className="hidden sm:block min-w-[60px]">
                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                              Defects
                            </span>
                            <span className="text-xl font-black text-black leading-none">{asset.defects}</span>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleExpand(asset.id)}
                            className={[
                              "h-9 w-9 rounded-full transition-all duration-300",
                              isExpanded
                                ? "bg-gray-900 text-white hover:bg-gray-900"
                                : "bg-gray-50 text-gray-400 hover:bg-gray-100",
                            ].join(" ")}
                            aria-label={isExpanded ? `Collapse ${asset.id}` : `Expand ${asset.id}`}
                          >
                            <ChevronDown
                              className={["h-5 w-5 transition-transform", isExpanded ? "rotate-180" : ""].join(" ")}
                            />
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="bg-white border-t border-gray-100 p-6 animate-in fade-in slide-in-from-top-1 duration-300">
                          <div className="space-y-8">
                            {(asset.defectItems || []).filter(Boolean).length === 0 ? (
                              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                <div className="space-y-3 lg:col-span-3">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <ImageIcon className="h-3.5 w-3.5 opacity-50" />
                                    Defect Image
                                  </div>
                                  {asset.imageUrl ? (
                                    <button
                                      type="button"
                                      className="aspect-[1.5/1] bg-gray-50 rounded-xl overflow-hidden border border-gray-200 shadow-inner max-w-[140px] cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-gray-900/20"
                                      onClick={() => setPreviewImage({ url: asset.imageUrl!, title: asset.name || "Defect image" })}
                                      aria-label="Open image preview"
                                    >
                                      <img
                                        src={asset.imageUrl}
                                        alt="Defect"
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                        referrerPolicy="no-referrer"
                                      />
                                    </button>
                                  ) : (
                                    <div className="aspect-[1.5/1] bg-gray-50 rounded-xl border border-gray-200 shadow-inner max-w-[140px] flex items-center justify-center text-gray-400 text-xs">
                                      <Camera className="h-4 w-4 mr-1" /> No image
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-3 lg:col-span-3">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <Info className="h-3.5 w-3.5 opacity-50" />
                                    Defect Detail
                                  </div>
                                  <p className="text-[13px] text-gray-700 leading-relaxed font-medium">
                                    {buildDefectDetail([])}
                                  </p>
                                </div>

                                <div className="space-y-3 lg:col-span-2">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <Hash className="h-3.5 w-3.5 opacity-50" />
                                    Defect ID
                                  </div>
                                  <div className="text-xs text-gray-400 font-mono">—</div>
                                </div>

                                <div className="space-y-3 lg:col-span-4">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <ClipboardList className="h-3.5 w-3.5" />
                                    Tasks
                                  </div>
                                  <ul className="space-y-2 text-[13px] text-gray-900 leading-relaxed font-semibold">
                                    <li className="flex gap-2">
                                      <span className="mt-[3px] h-1.5 w-1.5 rounded-full bg-gray-900 flex-shrink-0" />
                                      <span>Inspect and rectify the reported issue.</span>
                                    </li>
                                  </ul>
                                </div>
                              </div>
                            ) : (
                            (asset.defectItems || []).filter(Boolean).map((defect: any) => {
                              const defectIdLabel = String(defect?.source_defect_id || defect?.defect_id || defect?.id || "").trim();
                              const stableDefectImage = defect?.id ? `/api/work-orders/${workOrderId}/defects/${String(defect.id)}/before-photo/` : null;
                              const evidenceDefectImage = defect?.before_photo_url || null;
                              const defectImage = stableDefectImage || evidenceDefectImage || null;
                              const task =
                                asset.tasksByDefectId?.[String(defect.id)] ||
                                buildTasks([defect])[0] ||
                                "Inspect and rectify the reported issue.";

                              return (
                                <div key={String(defect.id)} className="grid grid-cols-1 gap-6 lg:grid-cols-12 pb-8 border-b border-gray-100 last:border-b-0 last:pb-0">
                                  <div className="space-y-3 lg:col-span-3">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <ImageIcon className="h-3.5 w-3.5 opacity-50" />
                                      Defect Image
                                    </div>
                                    {defectImage ? (
                                      <button
                                        type="button"
                                        className="aspect-[1.5/1] bg-gray-50 rounded-xl overflow-hidden border border-gray-200 shadow-inner max-w-[140px] cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-gray-900/20"
                                        onClick={() => setPreviewImage({ url: defectImage, title: asset.name || "Defect image" })}
                                        aria-label="Open image preview"
                                      >
                                        <img
                                          src={defectImage}
                                          alt="Defect"
                                          className="w-full h-full object-cover"
                                          loading="lazy"
                                          referrerPolicy="no-referrer"
                                          onError={(e) => {
                                            const img = e.currentTarget as HTMLImageElement;
                                            const fallback = evidenceDefectImage as string | null;
                                            if (fallback && img.src !== fallback) img.src = fallback;
                                          }}
                                        />
                                      </button>
                                    ) : (
                                      <div className="aspect-[1.5/1] bg-gray-50 rounded-xl border border-gray-200 shadow-inner max-w-[140px] flex items-center justify-center text-gray-400 text-xs">
                                        <Camera className="h-4 w-4 mr-1" /> No image
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-3 lg:col-span-3">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <Info className="h-3.5 w-3.5 opacity-50" />
                                      Defect Detail
                                    </div>
                                    <p className="text-[13px] text-gray-700 leading-relaxed font-medium">
                                      {defect.description || buildDefectDetail([defect])}
                                    </p>
                                  </div>

                                  <div className="space-y-3 lg:col-span-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <Hash className="h-3.5 w-3.5 opacity-50" />
                                      Defect ID
                                    </div>
                                    <div className="text-xs font-mono text-gray-700">{defectIdLabel || "—"}</div>
                                  </div>

                                  <div className="space-y-3 lg:col-span-4">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <ClipboardList className="h-3.5 w-3.5" />
                                      Tasks
                                    </div>
                                    <ul className="space-y-2 text-[13px] text-gray-900 leading-relaxed font-semibold">
                                      <li className="flex gap-2">
                                        <span className="mt-[3px] h-1.5 w-1.5 rounded-full bg-gray-900 flex-shrink-0" />
                                        <span>{task}</span>
                                      </li>
                                    </ul>
                                  </div>
                                </div>
                              );
                            }))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-lg p-20 flex flex-col items-center justify-center text-center shadow-sm">
                <div className="bg-gray-100 text-gray-900 p-4 rounded-full mb-4">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-md font-bold text-gray-900 tracking-tight">Operational Excellence</h3>
                <p className="text-xs text-gray-400 mt-1">
                  No defects found for this work order. Everything is within spec.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
        <Dialog open={!!previewImage} onOpenChange={(open) => { if (!open) setPreviewImage(null); }}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-5xl p-0 overflow-hidden">
            <DialogHeader className="px-5 pt-5">
              <DialogTitle className="truncate">{previewImage?.title || "Image preview"}</DialogTitle>
            </DialogHeader>
            <div className="px-5 pb-5">
              {previewImage?.url ? (
                <div className="rounded-xl border border-gray-200 bg-black/5 overflow-hidden">
                  <img
                    src={previewImage.url}
                    alt={previewImage.title}
                    className="w-full max-h-[75vh] object-contain bg-black/5"
                    draggable={false}
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.src = "https://via.placeholder.com/1200x800?text=No+Image+Available";
                    }}
                  />
                </div>
              ) : null}
            </div>
          </DialogContent>
        </Dialog>
      </AppLayout>
  );
}
