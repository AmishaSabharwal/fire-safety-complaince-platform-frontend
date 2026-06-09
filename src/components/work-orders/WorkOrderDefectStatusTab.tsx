import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Camera,
  ChevronDown,
  ClipboardList,
  Hash,
  Image as ImageIcon,
  Info,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getAsset, type AssetDetail } from "@/services/assets";
import {
  generateWorkOrderPlanTasksAi,
  type WorkOrderAiPlanTask,
  type WorkOrderDefect,
} from "@/services/workOrders";

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  major: "bg-orange-500/10 text-orange-700 border-orange-500/20",
  minor: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20",
};

function defectLabel(defect: WorkOrderDefect, index: number) {
  const description = String(defect?.description || "").trim();
  return description || `Defect ${index + 1}`;
}

function taskForDefect(
  defect: WorkOrderDefect,
  taskByDefectId: Record<string, WorkOrderAiPlanTask>,
) {
  const saved = String((defect as any)?.notes || "").trim();
  if (saved) return saved;
  return (
    taskByDefectId[String(defect.id)]?.task ||
    "Inspect and rectify the reported issue."
  );
}

type Props = {
  workOrderId: string;
  defects: WorkOrderDefect[];
};

export function WorkOrderDefectStatusTab({ workOrderId, defects }: Props) {
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);

  const { data: planTasks = [] } = useQuery({
    queryKey: ["wo-plan-tasks-ai", workOrderId],
    queryFn: async () => await generateWorkOrderPlanTasksAi(workOrderId),
    enabled: !!workOrderId && defects.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const taskByDefectId = useMemo(() => {
    const map: Record<string, WorkOrderAiPlanTask> = {};
    for (const t of planTasks) map[String(t.defect_id)] = t;
    return map;
  }, [planTasks]);

  const defectsByAssetId = useMemo(() => {
    const groups: Record<string, WorkOrderDefect[]> = {};
    for (const d of defects || []) {
      const assetId = String((d as any)?.asset || "").trim();
      if (!assetId) continue;
      if (!groups[assetId]) groups[assetId] = [];
      groups[assetId].push(d);
    }
    return groups;
  }, [defects]);

  const assetIds = useMemo(
    () => Object.keys(defectsByAssetId),
    [defectsByAssetId],
  );

  const { data: assetsById = {} } = useQuery<Record<string, AssetDetail>>({
    queryKey: ["wo-defect-assets", workOrderId, assetIds.join(",")],
    queryFn: async () => {
      const results = await Promise.all(
        assetIds.map(async (id) => {
          try {
            const asset = await getAsset(id);
            return [id, asset] as const;
          } catch {
            return [id, null] as const;
          }
        }),
      );
      return results.reduce<Record<string, AssetDetail>>((acc, [id, asset]) => {
        if (asset) acc[id] = asset;
        return acc;
      }, {});
    },
    enabled: assetIds.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (!defects.length)
    return <div className="p-6 text-sm text-gray-500">No defects found.</div>;

  return (
    <div className="space-y-4">
      {assetIds.map((assetId) => {
        const asset = assetsById[assetId];
        const defectsForAsset = defectsByAssetId[assetId] || [];
        const isExpanded = expandedAssetId === assetId;

        const fallbackAssetDefectImageUrl =
          (asset as any)?.defect_image_url || null;

        return (
          <Card
            key={assetId}
            className="border border-gray-900 rounded-xl overflow-hidden bg-white"
          >
            <CardContent className="p-0">
              <div className="p-4 flex items-center gap-6">
                <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                  <Camera className="h-5 w-5 text-red-500" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-gray-900 tracking-tight">
                    {asset?.asset_reference || assetId}
                  </div>
                  <div className="text-[13px] text-gray-500 font-medium truncate">
                    {asset?.name || "Asset"}
                  </div>
                </div>

                <div className="flex items-center gap-10 text-center">
                  <div className="hidden sm:block">
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                      Status
                    </span>
                    <span className="text-[10px] font-black tracking-tight text-black bg-gray-100 px-2 py-0.5 rounded border border-gray-200 uppercase">
                      Defective
                    </span>
                  </div>

                  <div className="hidden sm:block min-w-[60px]">
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                      Defects
                    </span>
                    <span className="text-xl font-black text-black leading-none">
                      {defectsForAsset.length}
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setExpandedAssetId(isExpanded ? null : assetId)
                    }
                    className={[
                      "h-9 w-9 rounded-full transition-all duration-300",
                      isExpanded
                        ? "bg-gray-900 text-white hover:bg-gray-900"
                        : "bg-gray-50 text-gray-400 hover:bg-gray-100",
                    ].join(" ")}
                    aria-label={isExpanded ? "Collapse asset" : "Expand asset"}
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
                  <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
                    <div className="hidden lg:grid lg:grid-cols-12 gap-6 px-5 py-3 bg-gray-50 border-b border-gray-200">
                      <div className="lg:col-span-2 flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                        <ImageIcon className="h-3.5 w-3.5 opacity-50" />
                        Defect Image
                      </div>
                      <div className="lg:col-span-2 flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                        <Hash className="h-3.5 w-3.5 opacity-50" />
                        Defect ID
                      </div>
                      <div className="lg:col-span-3 flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                        <Info className="h-3.5 w-3.5 opacity-50" />
                        Defect Detail
                      </div>
                      <div className="lg:col-span-5 flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                        <ClipboardList className="h-3.5 w-3.5" />
                        Task
                      </div>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {defectsForAsset.map((defect, idx) => {
                        const defectPk = defect?.id ? String(defect.id) : "";
                        const stableUrl = defectPk
                          ? `/api/work-orders/${workOrderId}/defects/${defectPk}/before-photo/`
                          : null;

                        const raw = String(
                          (defect as any)?.before_photo_url || "",
                        ).trim();
                        const initialSrc = raw
                          ? raw.startsWith("http")
                            ? raw
                            : stableUrl
                          : stableUrl;

                        const defectId = String(
                          (defect as any)?.source_defect_id ||
                            (defect as any)?.defect_id ||
                            "",
                        ).trim();
                        const taskText = taskForDefect(defect, taskByDefectId);

                        return (
                          <div key={defect.id} className="p-5">
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                              <div className="lg:col-span-2">
                                <div className="lg:hidden flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest mb-2">
                                  <ImageIcon className="h-3.5 w-3.5 opacity-50" />
                                  Defect Image
                                </div>
                                <div className="aspect-[1.5/1] bg-gray-50 rounded-xl overflow-hidden border border-gray-200 shadow-inner w-full max-w-[160px]">
                                  {initialSrc ? (
                                    <img
                                      src={initialSrc}
                                      alt={`Defect ${idx + 1}`}
                                      className="w-full h-full object-cover"
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      onError={(e) => {
                                        const img =
                                          e.currentTarget as HTMLImageElement;
                                        const stable = stableUrl || "";
                                        const fallback =
                                          (fallbackAssetDefectImageUrl as
                                            | string
                                            | null) || "";

                                        if (stable && img.src !== stable) {
                                          img.src = stable;
                                          return;
                                        }
                                        if (fallback && img.src !== fallback)
                                          img.src = fallback;
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                                      <Camera className="h-4 w-4 mr-1" /> No
                                      image
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="lg:col-span-2">
                                <div className="lg:hidden flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest mb-2">
                                  <Hash className="h-3.5 w-3.5 opacity-50" />
                                  Defect ID
                                </div>
                                <div className="text-xs font-mono text-gray-700 break-all">
                                  {defectId || "—"}
                                </div>
                              </div>

                              <div className="lg:col-span-3">
                                <div className="lg:hidden flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest mb-2">
                                  <Info className="h-3.5 w-3.5 opacity-50" />
                                  Defect Detail
                                </div>
                                <div className="flex items-start gap-2">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "mt-0.5 shrink-0 text-[10px] font-black uppercase tracking-widest border",
                                      SEVERITY_STYLES[defect.severity] ||
                                        "bg-gray-50 text-gray-700 border-gray-200",
                                    )}
                                  >
                                    {String(defect.severity || "minor")}
                                  </Badge>
                                  <p className="min-w-0 text-[13px] text-gray-700 leading-relaxed font-medium">
                                    {defectLabel(defect, idx)}
                                  </p>
                                </div>
                              </div>

                              <div className="lg:col-span-5">
                                <div className="lg:hidden flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest mb-2">
                                  <ClipboardList className="h-3.5 w-3.5" />
                                  Task
                                </div>
                                <div className="flex gap-2 text-[13px] text-gray-900 leading-relaxed font-semibold">
                                  <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-gray-900 flex-shrink-0" />
                                  <span className="min-w-0">{taskText}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
