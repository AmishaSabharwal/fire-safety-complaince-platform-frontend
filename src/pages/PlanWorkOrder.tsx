import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  getWorkOrder,
  listWorkOrderDefects,
  generateWorkOrderPlanTasksAi,
  optimizeWorkOrderPlanTaskAi,
  updateWorkOrderDefect,
  type WorkOrderAiPlanTask,
  type WorkOrderDefect,
  type WorkOrderDetail,
} from "@/services/workOrders";
import { getBuilding } from "@/services/buildings";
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
  Mail,
  Package,
  Phone,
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

  const [expandedAssetIds, setExpandedAssetIds] = useState<Set<string>>(
    new Set(),
  );
  const [expandedDefectIds, setExpandedDefectIds] = useState<Set<string>>(
    new Set(),
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeAssetId, setActiveAssetId] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [mobileBuildingCardOpen, setMobileBuildingCardOpen] = useState(false);
  const [taskByDefectId, setTaskByDefectId] = useState<Record<string, string>>(
    {},
  );
  const [activeDefectIdByAssetId, setActiveDefectIdByAssetId] = useState<
    Record<string, string>
  >({});
  const [taskTabByDefectId, setTaskTabByDefectId] = useState<
    Record<string, "write" | "ai" | "opt">
  >({});
  const [taskDraftByDefectId, setTaskDraftByDefectId] = useState<
    Record<string, string>
  >({});
  const [optimizedTaskByDefectId, setOptimizedTaskByDefectId] = useState<
    Record<string, string>
  >({});
  const [tasksPanelOpenByAssetId, setTasksPanelOpenByAssetId] = useState<
    Record<string, boolean>
  >({});
  const [savingTaskForDefectId, setSavingTaskForDefectId] = useState<
    string | null
  >(null);
  const [generatingTaskForDefectId, setGeneratingTaskForDefectId] = useState<
    string | null
  >(null);

  const { data: wo } = useQuery<WorkOrderDetail>({
    queryKey: ["plan-work-order", workOrderId, "work-order"],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const { data: building } = useQuery({
    queryKey: ["plan-work-order", workOrderId, "building", wo?.building || ""],
    queryFn: async () => getBuilding(String(wo?.building)),
    enabled: Boolean(wo?.building),
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const { data: planData, isLoading: planLoading } = useQuery<PlanData>({
    queryKey: ["plan-work-order", workOrderId, "plan-data"],
    queryFn: async () => {
      const defects = await listWorkOrderDefects(workOrderId);
      // Tasks are generated on-demand via "Generate Task" per defect.
      const aiTasksByDefectId: Record<string, string> = {};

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
        }),
      );

      const assetsByFloorId: Record<string, PlannedAsset[]> = {};
      for (const asset of assets.filter(Boolean) as AssetDetail[]) {
        const assetId = String(asset.id);
        const defectsForAsset = defectsByAssetId[assetId] || [];

        const floorId = asset.floor ? String(asset.floor) : "unknown";
        if (!assetsByFloorId[floorId]) assetsByFloorId[floorId] = [];

        // Use the asset image (tagged while placing the asset on the floor).
        // Defect evidence images are shown per-defect using `before_photo_url`.
        const assetImageUrl = asset.image_url || asset.image_file || null;

        const tasksByDefectId = defectsForAsset.reduce<Record<string, string>>(
          (acc, d) => {
            const task = aiTasksByDefectId[String(d.id)];
            if (task) acc[String(d.id)] = task;
            return acc;
          },
          {},
        );

        assetsByFloorId[floorId].push({
          id: asset.asset_reference || assetId,
          name: asset.name || "Asset",
          status: "DEFECTIVE",
          defects: defectsForAsset.length,
          defectItems: defectsForAsset,
          tasksByDefectId,
          imageUrl: assetImageUrl,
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
    if (!planData?.assetsByFloorId) return;
    const defects = Object.values(planData.assetsByFloorId)
      .flat()
      .flatMap((a) => a.defectItems || [])
      .filter(Boolean);

    if (!defects.length) return;

    setTaskByDefectId((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const d of defects) {
        const key = String(d?.id || "").trim();
        const notes = String(d?.notes || "").trim();
        if (!key || !notes) continue;
        if (next[key] == null || String(next[key] || "").trim() === "") {
          next[key] = notes;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [planData?.assetsByFloorId]);

  useEffect(() => {
    if (!activeAssetId && defectAssets.length)
      setActiveAssetId(defectAssets[0].id);
  }, [activeAssetId, defectAssets]);

  useEffect(() => {
    if (!defectAssets.length) return;
    setExpandedAssetIds((current) => {
      const next = new Set(current);
      for (const asset of defectAssets) next.add(asset.id);
      return next;
    });
  }, [defectAssets]);

  const activeAssetLabel =
    defectAssets.find((a) => a.id === activeAssetId)?.id || "Select asset";
  const hasAssignedTeam = Boolean(wo?.team || wo?.assigned_to);
  const showAssignArrow = defectAssets.length > 0 && hasAssignedTeam;

  const toggleExpand = (id: string) => {
    setExpandedAssetIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDefectExpand = (defectId: string) => {
    setExpandedDefectIds((current) => {
      const next = new Set(current);
      if (next.has(defectId)) next.delete(defectId);
      else next.add(defectId);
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
                <h1 className="text-[22px] font-bold text-gray-900 leading-tight">
                  Plan Work Order
                </h1>
              </div>
              <p className="text-sm text-gray-500">
                Review defects and tasks before assigning and scheduling.
              </p>
            </div>
          </div>
        </div>

        {/* Mobile: Asset selector intentionally hidden (assets are shown inline). */}
        <div className="hidden bg-white border-b border-gray-200 px-4 py-2.5 items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
            Assets with Defects
          </span>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg transition-all"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
            {activeAssetLabel}
            <svg
              className={`w-3 h-3 transition-transform duration-200 ${sidebarOpen ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {/* Mobile: Collapsible asset selector intentionally hidden. */}

        {!workOrderId ? (
          <div className="bg-white border border-gray-200 rounded-lg p-8 text-sm text-gray-600 shadow-sm">
            Missing work order context. Open this page from a Work Order and
            click “Plan Work Order”.
          </div>
        ) : null}

        {/* Layout: left cards + right defects (side-by-side on desktop) */}
        <div className="grid grid-cols-1 gap-6 lg:gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:items-start">
          {/* Left (row 1): Work Order summary */}
          <div className="w-full lg:col-span-3 lg:col-start-1 lg:row-start-1 lg:max-w-[320px] lg:justify-self-start">
            <div
              className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden cursor-pointer lg:cursor-default lg:pointer-events-none"
              role="button"
              tabIndex={0}
              onClick={() => setMobileBuildingCardOpen((v) => !v)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setMobileBuildingCardOpen((v) => !v);
                }
              }}
            >
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-9 h-9 bg-gray-900 rounded-lg flex items-center justify-center text-white shadow-sm">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-black tracking-tight uppercase text-gray-900 truncate">
                      {wo?.work_order_number ||
                        (workOrderId ? `WO-${workOrderId}` : "WORK ORDER")}
                    </div>
                    <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest truncate">
                      {wo?.building_name || "—"}
                    </div>
                  </div>

                  <div className="lg:hidden text-gray-500">
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${mobileBuildingCardOpen ? "rotate-180" : ""}`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile/Tablet: Building details (toggle from Work Order summary) */}
          {mobileBuildingCardOpen ? (
            <div className="w-full lg:hidden">
              <div className="rounded-2xl bg-gray-50 border border-gray-200 shadow-xl shadow-gray-200/60 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[10px] font-black tracking-widest uppercase text-gray-600">
                        Building Unit
                      </div>
                      <div className="text-[15px] font-black text-gray-900 tracking-tight truncate">
                        {building?.name || wo?.building_name || "-"}
                      </div>
                    </div>
                    {building?.reference_code ? (
                      <div className="text-[10px] font-black tracking-widest uppercase text-gray-700 bg-white border border-gray-200 px-3 py-1.5 rounded-full shrink-0">
                        {String(building.reference_code)}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5 space-y-4 text-sm">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                        Location
                      </div>
                      <div className="text-[13px] text-gray-900 font-semibold leading-snug break-words">
                        {building?.address || "-"}
                      </div>
                      <div className="text-[11px] text-gray-500 font-semibold">
                        {[building?.city, building?.postcode]
                          .filter(Boolean)
                          .join(", ") || ""}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                        Manager
                      </div>
                      <div className="text-[13px] text-gray-900 font-semibold">
                        {building?.responsible_person_name || "-"}
                      </div>
                    </div>

                    <div className="h-px bg-gray-200" />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                          Verification
                        </div>
                        <div className="flex items-center gap-2 text-[13px] text-gray-900 font-semibold">
                          <span className="h-2 w-2 rounded-full bg-gray-400" />
                          Pending Review
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-gray-200 px-4 py-3 space-y-2">
                      {building?.responsible_person_email ? (
                        <div className="flex items-center gap-2 text-[12px] text-gray-700 font-semibold">
                          <Mail className="h-4 w-4 text-gray-500" />
                          <span className="break-all">
                            {building.responsible_person_email}
                          </span>
                        </div>
                      ) : null}
                      {building?.responsible_person_phone ? (
                        <div className="flex items-center gap-2 text-[12px] text-gray-700 font-semibold">
                          <Phone className="h-4 w-4 text-gray-500" />
                          <span className="break-all">
                            {building.responsible_person_phone}
                          </span>
                        </div>
                      ) : null}
                      {!building?.responsible_person_email &&
                      !building?.responsible_person_phone ? (
                        <div className="text-[12px] text-gray-500 font-semibold">
                          -”
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Left (row 2): Building details */}
          <div className="hidden lg:block w-full lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:max-w-[320px] lg:justify-self-start">
            <div className="rounded-2xl bg-gray-50 border border-gray-200 shadow-xl shadow-gray-200/60 overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black tracking-widest uppercase text-gray-600">
                      Building Unit
                    </div>
                    <div className="text-[15px] font-black text-gray-900 tracking-tight truncate">
                      {building?.name || wo?.building_name || "—"}
                    </div>
                  </div>
                  {building?.reference_code ? (
                    <div className="text-[10px] font-black tracking-widest uppercase text-gray-700 bg-white border border-gray-200 px-3 py-1.5 rounded-full shrink-0">
                      {String(building.reference_code)}
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 space-y-4 text-sm">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                      Location
                    </div>
                    <div className="text-[13px] text-gray-900 font-semibold leading-snug break-words">
                      {building?.address || "—"}
                    </div>
                    <div className="text-[11px] text-gray-500 font-semibold">
                      {[building?.city, building?.postcode]
                        .filter(Boolean)
                        .join(", ") || ""}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                      Manager
                    </div>
                    <div className="text-[13px] text-gray-900 font-semibold">
                      {building?.responsible_person_name || "—"}
                    </div>
                  </div>

                  <div className="h-px bg-gray-200" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                        Verification
                      </div>
                      <div className="flex items-center gap-2 text-[13px] text-gray-900 font-semibold">
                        <span className="h-2 w-2 rounded-full bg-gray-400" />
                        Pending Review
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white border border-gray-200 px-4 py-3 space-y-2">
                    {building?.responsible_person_email ? (
                      <div className="flex items-center gap-2 text-[12px] text-gray-700 font-semibold">
                        <Mail className="h-4 w-4 text-gray-500" />
                        <span className="break-all">
                          {building.responsible_person_email}
                        </span>
                      </div>
                    ) : null}
                    {building?.responsible_person_phone ? (
                      <div className="flex items-center gap-2 text-[12px] text-gray-700 font-semibold">
                        <Phone className="h-4 w-4 text-gray-500" />
                        <span className="break-all">
                          {building.responsible_person_phone}
                        </span>
                      </div>
                    ) : null}
                    {!building?.responsible_person_email &&
                    !building?.responsible_person_phone ? (
                      <div className="text-[12px] text-gray-500 font-semibold">
                        —
                      </div>
                    ) : null}
                  </div>

                  <div className="hidden">
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                      City / Postcode
                    </div>
                    <div className="text-[13px] text-gray-900 font-semibold">
                      {[building?.city, building?.postcode]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </div>
                  </div>

                  <div className="hidden">
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                      Contact
                    </div>
                    <div className="text-[13px] text-gray-900 font-semibold">
                      {building?.responsible_person_email ||
                      building?.responsible_person_phone
                        ? [
                            building?.responsible_person_email,
                            building?.responsible_person_phone,
                          ]
                            .filter(Boolean)
                            .join(" • ")
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 w-full lg:col-span-9 lg:col-start-4 lg:row-start-1">
            <div className="flex items-center justify-between">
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
                className={
                  showAssignArrow
                    ? "h-10 w-10 rounded-xl shadow-xl shadow-gray-200 bg-gray-900 hover:bg-gray-800"
                    : "gap-2 rounded-xl px-5 py-2.5 font-bold text-xs shadow-xl shadow-gray-200 bg-gray-900 hover:bg-gray-800"
                }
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
          </div>

          <section className="min-w-0 w-full lg:col-span-9 lg:col-start-4 lg:row-start-2">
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
                        <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 overflow-hidden flex items-center justify-center">
                          {asset.imageUrl ? (
                            <img
                              src={asset.imageUrl}
                              alt={asset.name || "Asset image"}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <Camera className="h-5 w-5 text-red-500" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="text-[15px] font-bold text-gray-900 tracking-tight">
                            {asset.id}
                          </div>
                          <div className="text-[13px] text-gray-500 font-medium truncate">
                            {asset.name}
                          </div>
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
                            <span className="text-xl font-black text-black leading-none">
                              {asset.defects}
                            </span>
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
                            aria-label={
                              isExpanded
                                ? `Collapse ${asset.id}`
                                : `Expand ${asset.id}`
                            }
                          >
                            <ChevronDown
                              className={[
                                "h-5 w-5 transition-transform",
                                isExpanded ? "rotate-180" : "",
                              ].join(" ")}
                            />
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="bg-white border-t border-gray-100 p-6 animate-in fade-in slide-in-from-top-1 duration-300">
                          <div className="space-y-8">
                            {(asset.defectItems || []).filter(Boolean)
                              .length === 0 ? (
                              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                <div className="space-y-3 lg:col-span-3 lg:order-1">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <ImageIcon className="h-3.5 w-3.5 opacity-50" />
                                    Defect Image
                                  </div>
                                  {asset.imageUrl ? (
                                    <button
                                      type="button"
                                      className="aspect-[1.5/1] bg-gray-50 rounded-xl overflow-hidden border border-gray-200 shadow-inner max-w-[140px] cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-gray-900/20"
                                      onClick={() =>
                                        setPreviewImage({
                                          url: asset.imageUrl!,
                                          title: asset.name || "Defect image",
                                        })
                                      }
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
                                      <Camera className="h-4 w-4 mr-1" /> No
                                      image
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-3 lg:col-span-3 lg:order-3">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <Info className="h-3.5 w-3.5 opacity-50" />
                                    Defect Detail
                                  </div>
                                  <p className="text-[13px] text-gray-700 leading-relaxed font-medium">
                                    {buildDefectDetail([])}
                                  </p>
                                </div>

                                <div className="space-y-3 lg:col-span-2 lg:order-2">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <Hash className="h-3.5 w-3.5 opacity-50" />
                                    Defect ID
                                  </div>
                                  <div className="text-xs text-gray-400 font-mono">
                                    —
                                  </div>
                                </div>

                                <div className="space-y-3 lg:col-span-4 lg:order-4">
                                  <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                    <ClipboardList className="h-3.5 w-3.5" />
                                    Tasks
                                  </div>
                                  <ul className="space-y-2 text-[13px] text-gray-900 leading-relaxed font-semibold">
                                    <li className="flex gap-2">
                                      <span className="mt-[3px] h-1.5 w-1.5 rounded-full bg-gray-900 flex-shrink-0" />
                                      <span>
                                        Inspect and rectify the reported issue.
                                      </span>
                                    </li>
                                  </ul>
                                </div>
                              </div>
                            ) : (
                              (() => {
                                const defects = (
                                  asset.defectItems || []
                                ).filter(Boolean) as WorkOrderDefect[];
                                const firstDefectId = String(
                                  defects?.[0]?.id || "",
                                );
                                const activeDefectId = String(
                                  activeDefectIdByAssetId[asset.id] ||
                                    firstDefectId ||
                                    "",
                                );
                                const activeDefect =
                                  defects.find(
                                    (d) =>
                                      String(d?.id || "") === activeDefectId,
                                  ) ||
                                  defects[0] ||
                                  null;

                                const defectKey = String(
                                  activeDefect?.id || "",
                                ).trim();
                                const activeTab =
                                  (defectKey && taskTabByDefectId[defectKey]) ||
                                  "write";
                                const savedTask = defectKey
                                  ? (taskByDefectId[defectKey] ?? "")
                                  : "";
                                const draft = defectKey
                                  ? (taskDraftByDefectId[defectKey] ?? "")
                                  : "";
                                const optimizedTask = defectKey
                                  ? (optimizedTaskByDefectId[defectKey] ?? "")
                                  : "";
                                const isGeneratingTask =
                                  Boolean(defectKey) &&
                                  generatingTaskForDefectId === defectKey;
                                const isSavingTask =
                                  Boolean(defectKey) &&
                                  savingTaskForDefectId === defectKey;
                                const charCount = (draft || "").length;
                                const maxChars = 500;
                                const isTasksPanelOpen =
                                  Boolean(tasksPanelOpenByAssetId[asset.id]) &&
                                  Boolean(defectKey);

                                const setTab = (
                                  next: "write" | "ai" | "opt",
                                ) => {
                                  if (!defectKey) return;
                                  setTaskTabByDefectId((prev) => ({
                                    ...prev,
                                    [defectKey]: next,
                                  }));
                                };

                                const setDraft = (next: string) => {
                                  if (!defectKey) return;
                                  setTaskDraftByDefectId((prev) => ({
                                    ...prev,
                                    [defectKey]: next,
                                  }));
                                };

                                const applyTaskText = (text: string) => {
                                  const next = String(text || "").trim();
                                  if (!defectKey || !next) return;
                                  setDraft(next);
                                };

                                return (
                                  <div className="space-y-4">
                                    <div className="space-y-3">
                                      <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                        <Package className="h-3.5 w-3.5 opacity-50" />
                                        Defects ({defects.length})
                                      </div>

                                      <div className="space-y-2">
                                        {defects.map((defect) => {
                                          const isActive =
                                            String(defect?.id || "") ===
                                            String(activeDefect?.id || "");
                                          const rowIdLabel = String(
                                            defect?.source_defect_id ||
                                              defect?.defect_id ||
                                              defect?.id ||
                                              "",
                                          ).trim();
                                          const rowImage =
                                            defect?.before_photo_url || null;

                                          return (
                                            <div
                                              key={String(
                                                defect?.id || rowIdLabel,
                                              )}
                                              className="space-y-2"
                                            >
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextId = String(
                                                    defect?.id || "",
                                                  ).trim();
                                                  if (!nextId) return;

                                                  const wasSameDefect =
                                                    nextId === activeDefectId;
                                                  const wasOpen = Boolean(
                                                    tasksPanelOpenByAssetId[
                                                      asset.id
                                                    ],
                                                  );
                                                  const nextOpen = wasSameDefect
                                                    ? !wasOpen
                                                    : true;

                                                  setActiveDefectIdByAssetId(
                                                    (prev) => ({
                                                      ...prev,
                                                      [asset.id]: nextId,
                                                    }),
                                                  );
                                                  setTasksPanelOpenByAssetId(
                                                    (prev) => ({
                                                      ...prev,
                                                      [asset.id]: nextOpen,
                                                    }),
                                                  );
                                                  if (
                                                    !taskTabByDefectId[nextId]
                                                  ) {
                                                    setTaskTabByDefectId(
                                                      (prev) => ({
                                                        ...prev,
                                                        [nextId]: "ai",
                                                      }),
                                                    );
                                                  }
                                                }}
                                                className={[
                                                  "w-full text-left rounded-xl border bg-white px-4 py-3",
                                                  "flex items-center gap-4 transition-colors",
                                                  isActive
                                                    ? "border-gray-900/20 ring-1 ring-gray-900/10"
                                                    : "border-gray-200 hover:border-gray-300",
                                                ].join(" ")}
                                              >
                                                <div className="h-14 w-14 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center flex-shrink-0">
                                                  {rowImage ? (
                                                    <img
                                                      src={rowImage}
                                                      alt="Defect"
                                                      className="h-full w-full object-cover"
                                                      loading="lazy"
                                                    />
                                                  ) : (
                                                    <Camera className="h-4 w-4 text-gray-400" />
                                                  )}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                  <div className="text-[11px] font-mono text-gray-500 truncate">
                                                    {rowIdLabel || "—"}
                                                  </div>
                                                  <div className="text-[13px] font-semibold text-gray-900 truncate">
                                                    {String(
                                                      defect?.description || "",
                                                    ).trim() ||
                                                      "No defect detail available."}
                                                  </div>
                                                </div>

                                                <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                              </button>

                                              {isActive &&
                                              Boolean(
                                                tasksPanelOpenByAssetId[
                                                  asset.id
                                                ],
                                              ) ? (
                                                <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                                                  <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                                    <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2">
                                                      <ClipboardList className="h-4 w-4 text-gray-900" />
                                                      <div className="text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                                        Tasks
                                                      </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setTab("write")
                                                        }
                                                        className={[
                                                          "h-8 px-3 rounded-md text-[11px] font-bold border transition-colors",
                                                          activeTab === "write"
                                                            ? "bg-gray-900 text-white border-gray-900"
                                                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300",
                                                        ].join(" ")}
                                                      >
                                                        Write Task
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setTab("ai")
                                                        }
                                                        className={[
                                                          "h-8 px-3 rounded-md text-[11px] font-bold border transition-colors",
                                                          activeTab === "ai"
                                                            ? "bg-gray-900 text-white border-gray-900"
                                                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300",
                                                        ].join(" ")}
                                                      >
                                                        AI Generate Task
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setTab("opt")
                                                        }
                                                        className={[
                                                          "h-8 px-3 rounded-md text-[11px] font-bold border transition-colors",
                                                          activeTab === "opt"
                                                            ? "bg-gray-900 text-white border-gray-900"
                                                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300",
                                                        ].join(" ")}
                                                      >
                                                        Optimize with AI
                                                      </button>
                                                    </div>
                                                  </div>

                                                  <div className="p-4">
                                                    {activeTab === "opt" ? (
                                                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                        <div className="space-y-2">
                                                          <div className="text-[11px] font-bold text-gray-700">
                                                            Your task
                                                          </div>
                                                          <textarea
                                                            value={draft}
                                                            onChange={(e) =>
                                                              setDraft(
                                                                e.target.value,
                                                              )
                                                            }
                                                            maxLength={maxChars}
                                                            placeholder="Write your task..."
                                                            className="w-full min-h-[120px] rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-gray-900/10"
                                                          />
                                                          <div className="flex items-center justify-between">
                                                            <div className="text-[11px] text-gray-400 font-semibold">
                                                              {charCount} /{" "}
                                                              {maxChars}{" "}
                                                              characters
                                                            </div>
                                                            <Button
                                                              type="button"
                                                              className="h-9 px-3 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:text-white"
                                                              disabled={
                                                                !defectKey ||
                                                                isGeneratingTask ||
                                                                !(
                                                                  draft || ""
                                                                ).trim()
                                                              }
                                                              onClick={async () => {
                                                                if (!defectKey)
                                                                  return;
                                                                setOptimizedTaskByDefectId(
                                                                  (prev) => ({
                                                                    ...prev,
                                                                    [defectKey]:
                                                                      "",
                                                                  }),
                                                                );
                                                                setGeneratingTaskForDefectId(
                                                                  defectKey,
                                                                );
                                                                try {
                                                                  const optimized =
                                                                    await optimizeWorkOrderPlanTaskAi(
                                                                      workOrderId,
                                                                      {
                                                                        defect_id:
                                                                          defectKey,
                                                                        manual_task:
                                                                          String(
                                                                            draft ||
                                                                              "",
                                                                          ).trim(),
                                                                      },
                                                                    );
                                                                  const rawTask =
                                                                    optimized?.task;
                                                                  // Unwrap nested { task: "..." } shape
                                                                  const taskText =
                                                                    typeof rawTask ===
                                                                      "object" &&
                                                                    rawTask !==
                                                                      null
                                                                      ? (
                                                                          rawTask as {
                                                                            task?: string;
                                                                          }
                                                                        ).task
                                                                      : rawTask;
                                                                  if (
                                                                    taskText
                                                                  ) {
                                                                    setOptimizedTaskByDefectId(
                                                                      (
                                                                        prev,
                                                                      ) => ({
                                                                        ...prev,
                                                                        [defectKey]:
                                                                          String(
                                                                            taskText,
                                                                          ),
                                                                      }),
                                                                    );
                                                                  }
                                                                } finally {
                                                                  setGeneratingTaskForDefectId(
                                                                    null,
                                                                  );
                                                                }
                                                              }}
                                                            >
                                                              {isGeneratingTask
                                                                ? "Optimizing..."
                                                                : "Optimise"}
                                                            </Button>
                                                          </div>
                                                        </div>

                                                        <div className="space-y-2">
                                                          <div className="flex items-center justify-between gap-3">
                                                            <div className="text-[11px] font-bold text-gray-700">
                                                              AI optimized task
                                                            </div>
                                                            <button
                                                              type="button"
                                                              className="text-[11px] font-semibold text-gray-500 hover:text-gray-700"
                                                            >
                                                              AI suggestion
                                                            </button>
                                                          </div>
                                                          <div className="min-h-[120px] rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-[13px] text-gray-900 whitespace-pre-wrap break-words">
                                                            {(
                                                              optimizedTask ||
                                                              ""
                                                            ).trim()
                                                              ? String(
                                                                  optimizedTask ||
                                                                    "",
                                                                ).trim()
                                                              : "Generate an optimized task for this defect."}
                                                          </div>
                                                          <div className="flex justify-end">
                                                            <Button
                                                              type="button"
                                                              className="h-9 px-3 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:text-white"
                                                              disabled={
                                                                !defectKey ||
                                                                !(
                                                                  optimizedTask ||
                                                                  ""
                                                                ).trim()
                                                              }
                                                              onClick={() =>
                                                                applyTaskText(
                                                                  optimizedTask,
                                                                )
                                                              }
                                                            >
                                                              Use this task
                                                            </Button>
                                                          </div>
                                                          <div className="flex justify-end pt-1">
                                                            <Button
                                                              type="button"
                                                              className="h-9 px-4 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:text-white"
                                                              disabled={
                                                                !defectKey ||
                                                                isSavingTask ||
                                                                !String(
                                                                  optimizedTask ||
                                                                    draft ||
                                                                    "",
                                                                ).trim()
                                                              }
                                                              onClick={async () => {
                                                                if (!defectKey)
                                                                  return;
                                                                const text =
                                                                  String(
                                                                    optimizedTask ||
                                                                      draft ||
                                                                      "",
                                                                  ).trim();
                                                                if (!text)
                                                                  return;
                                                                setSavingTaskForDefectId(
                                                                  defectKey,
                                                                );
                                                                try {
                                                                  await updateWorkOrderDefect(
                                                                    workOrderId,
                                                                    defectKey,
                                                                    {
                                                                      notes:
                                                                        text,
                                                                    },
                                                                  );
                                                                  setTaskByDefectId(
                                                                    (prev) => ({
                                                                      ...prev,
                                                                      [defectKey]:
                                                                        text,
                                                                    }),
                                                                  );
                                                                  setDraft(
                                                                    text,
                                                                  );
                                                                } finally {
                                                                  setSavingTaskForDefectId(
                                                                    null,
                                                                  );
                                                                }
                                                              }}
                                                            >
                                                              {isSavingTask
                                                                ? "Saving..."
                                                                : "Save"}
                                                            </Button>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    ) : (
                                                      <div className="space-y-2">
                                                        <textarea
                                                          value={draft}
                                                          onChange={(e) =>
                                                            setDraft(
                                                              e.target.value,
                                                            )
                                                          }
                                                          maxLength={maxChars}
                                                          placeholder={
                                                            activeTab === "ai"
                                                              ? "Describe what you want to generate..."
                                                              : "Enter task details..."
                                                          }
                                                          className="w-full min-h-[120px] rounded-lg border border-gray-200 px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-gray-900/10"
                                                        />
                                                        <div className="flex items-center justify-between gap-3">
                                                          <div className="text-[11px] text-gray-400 font-semibold">
                                                            {charCount} /{" "}
                                                            {maxChars}{" "}
                                                            characters
                                                          </div>
                                                          {activeTab ===
                                                          "ai" ? (
                                                            <Button
                                                              type="button"
                                                              className="h-9 px-3 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:text-white"
                                                              disabled={
                                                                !defectKey ||
                                                                isGeneratingTask
                                                              }
                                                              onClick={async () => {
                                                                if (!defectKey)
                                                                  return;
                                                                setGeneratingTaskForDefectId(
                                                                  defectKey,
                                                                );
                                                                try {
                                                                  const aiTasks =
                                                                    await generateWorkOrderPlanTasksAi(
                                                                      workOrderId,
                                                                      {
                                                                        defect_ids:
                                                                          [
                                                                            defectKey,
                                                                          ],
                                                                      },
                                                                    );
                                                                  const aiTask =
                                                                    (
                                                                      aiTasks ||
                                                                      []
                                                                    ).find(
                                                                      (
                                                                        t: WorkOrderAiPlanTask,
                                                                      ) =>
                                                                        String(
                                                                          t?.defect_id,
                                                                        ) ===
                                                                        defectKey,
                                                                    )?.task;
                                                                  if (aiTask) {
                                                                    setDraft(
                                                                      String(
                                                                        aiTask,
                                                                      ),
                                                                    );
                                                                  }
                                                                } finally {
                                                                  setGeneratingTaskForDefectId(
                                                                    null,
                                                                  );
                                                                }
                                                              }}
                                                            >
                                                              {isGeneratingTask
                                                                ? "Generating..."
                                                                : "Generate Task"}
                                                            </Button>
                                                          ) : null}
                                                        </div>

                                                        <div className="flex justify-end pt-1">
                                                          <Button
                                                            type="button"
                                                            className="h-9 px-4 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:text-white"
                                                            disabled={
                                                              !defectKey ||
                                                              isSavingTask ||
                                                              !String(
                                                                draft || "",
                                                              ).trim()
                                                            }
                                                            onClick={async () => {
                                                              if (!defectKey)
                                                                return;
                                                              const text =
                                                                String(
                                                                  draft || "",
                                                                ).trim();
                                                              if (!text) return;
                                                              setSavingTaskForDefectId(
                                                                defectKey,
                                                              );
                                                              try {
                                                                await updateWorkOrderDefect(
                                                                  workOrderId,
                                                                  defectKey,
                                                                  {
                                                                    notes: text,
                                                                  },
                                                                );
                                                                setTaskByDefectId(
                                                                  (prev) => ({
                                                                    ...prev,
                                                                    [defectKey]:
                                                                      text,
                                                                  }),
                                                                );
                                                              } finally {
                                                                setSavingTaskForDefectId(
                                                                  null,
                                                                );
                                                              }
                                                            }}
                                                          >
                                                            {isSavingTask
                                                              ? "Saving..."
                                                              : "Save"}
                                                          </Button>
                                                        </div>
                                                      </div>
                                                    )}

                                                    <div className="pt-2">
                                                      {(
                                                        savedTask || ""
                                                      ).trim() ? (
                                                        <div className="text-[13px] text-gray-900 font-semibold">
                                                          {(
                                                            savedTask || ""
                                                          ).trim()}
                                                        </div>
                                                      ) : (
                                                        <div className="text-[12px] text-gray-400 font-semibold">
                                                          No tasks added yet.
                                                          Add tasks manually or
                                                          use AI to generate.
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>
                                                </div>
                                              ) : null}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })() /*
                            (asset.defectItems || []).filter(Boolean).map((defect: WorkOrderDefect) => {
                              const defectIdLabel = String(defect?.source_defect_id || defect?.defect_id || defect?.id || "").trim();
                              const defectKey = String(defect?.id || "").trim();
                              const defectImage = defect?.before_photo_url || null;
                              // Do not prefill task input. Admin can type manually or generate via AI.
                              const currentTask = defectKey ? (taskByDefectId[defectKey] ?? "") : "";
                              const isGeneratingTask = Boolean(defectKey) && generatingTaskForDefectId === defectKey;

                              return (
                                <div key={String(defect.id)} className="grid grid-cols-1 gap-6 lg:grid-cols-12 pb-8 border-b border-gray-100 last:border-b-0 last:pb-0">
                                  <div className="space-y-3 lg:col-span-3 lg:order-1">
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
                                        />
                                      </button>
                                    ) : (
                                      <div className="aspect-[1.5/1] bg-gray-50 rounded-xl border border-gray-200 shadow-inner max-w-[140px] flex items-center justify-center text-gray-400 text-xs">
                                        <Camera className="h-4 w-4 mr-1" /> No image
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-3 lg:col-span-3 lg:order-3">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <Info className="h-3.5 w-3.5 opacity-50" />
                                      Defect Detail
                                    </div>
                                    <p className="text-[13px] text-gray-700 leading-relaxed font-medium">
                                      {defect.description || buildDefectDetail([defect])}
                                    </p>
                                  </div>

                                  <div className="space-y-3 lg:col-span-2 lg:order-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <Hash className="h-3.5 w-3.5 opacity-50" />
                                      Defect ID
                                    </div>
                                    <div className="text-xs font-mono text-gray-700">{defectIdLabel || "—"}</div>
                                  </div>

                                  <div className="space-y-3 lg:col-span-4 lg:order-4">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                      <ClipboardList className="h-3.5 w-3.5" />
                                      Tasks
                                    </div>

                                    <div className="flex gap-2 items-center">
                                      <Input
                                        value={currentTask || ""}
                                        onChange={(e) => {
                                          const next = e.target.value;
                                          if (!defectKey) return;
                                          setTaskByDefectId((prev) => ({ ...prev, [defectKey]: next }));
                                        }}
                                        placeholder="Enter task (optional)"
                                        className="h-9"
                                      />
                                      <Button
                                        type="button"
                                        className="h-9 px-3 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-300 disabled:text-white"
                                        disabled={!defectKey || isGeneratingTask}
                                        onClick={async () => {
                                          if (!defectKey) return;
                                          setGeneratingTaskForDefectId(defectKey);
                                          try {
                                            const aiTasks = await generateWorkOrderPlanTasksAi(workOrderId, { defect_ids: [defectKey] });
                                            const aiTask = (aiTasks || []).find((t: WorkOrderAiPlanTask) => String(t?.defect_id) === defectKey)?.task;
                                            if (aiTask) {
                                              setTaskByDefectId((prev) => ({ ...prev, [defectKey]: String(aiTask) }));
                                            }
                                          } finally {
                                            setGeneratingTaskForDefectId(null);
                                          }
                                        }}
                                      >
                                        {isGeneratingTask ? "Generating..." : "Generate Task"}
                                      </Button>
                                    </div>
                                    {(currentTask || "").trim() ? (
                                      <ul className="space-y-2 text-[13px] text-gray-900 leading-relaxed font-semibold">
                                        <li className="flex gap-2">
                                          <span className="mt-[3px] h-1.5 w-1.5 rounded-full bg-gray-900 flex-shrink-0" />
                                          <span>{(currentTask || "").trim()}</span>
                                        </li>
                                      </ul>
                                    ) : (
                                      <div className="text-[12px] text-gray-400 font-semibold">No task added.</div>
                                    )}
                                  </div>
                                </div>
                              );
                            */
                            )}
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
                <h3 className="text-md font-bold text-gray-900 tracking-tight">
                  Operational Excellence
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  No defects found for this work order. Everything is within
                  spec.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
      <Dialog
        open={!!previewImage}
        onOpenChange={(open) => {
          if (!open) setPreviewImage(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-5xl p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle className="truncate">
              {previewImage?.title || "Image preview"}
            </DialogTitle>
          </DialogHeader>
          <div className="px-5 pb-5">
            {previewImage?.url ? (
              <div className="rounded-xl border border-gray-200 bg-black/5 overflow-hidden">
                <img
                  src={previewImage.url}
                  alt={previewImage.title}
                  className="w-full max-h-[75vh] object-contain bg-black/5"
                  draggable={false}
                />
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
