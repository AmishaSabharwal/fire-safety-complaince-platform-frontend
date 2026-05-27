import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ClipboardList,
  Image as ImageIcon,
  MapPin,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ImagePreviewDialog } from "@/components/common/ImagePreviewDialog";
import { cn } from "@/lib/utils";
import { getAsset, type AssetDetail } from "@/services/assets";
import {
  generateWorkOrderPlanTasksAi,
  type WorkOrderAiPlanTask,
  type WorkOrderDefect,
} from "@/services/workOrders";
import { getCommentDetails, getTaskDetail } from "@/services/tasks";

type Members = {
  id: string;
  team: string;
  user: string;
  user_name?: string;
  user_email?: string;
  role: "member" | "leader" | (string & {});
  joined_at: string;
  created_at: string;
};

type Props = {
  workOrderId: string;
  defects: WorkOrderDefect[];
  members: Members[];
  focusedAssetId?: string | null;
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: "border-red-200 bg-red-50 text-red-700",
  major: "border-orange-200 bg-orange-50 text-orange-700",
  minor: "border-sky-200 bg-sky-50 text-sky-700",
};

const STATUS_STYLES: Record<string, string> = {
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  complete: "border-emerald-200 bg-emerald-50 text-emerald-700",
  resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  in_progress: "border-blue-200 bg-blue-50 text-blue-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
};

function defectCode(defect: WorkOrderDefect) {
  return (
    String(
      (defect as any)?.source_defect_id ||
        (defect as any)?.defect_id ||
        defect?.id ||
        "",
    ).trim() || "DEFECT"
  ).toUpperCase();
}

function statusLabel(value: any) {
  return String(value || "pending").replace(/_/g, " ");
}

function severityLabel(value: any) {
  return String(value || "minor").replace(/_/g, " ");
}

function defectDescription(defect?: WorkOrderDefect | null) {
  return String(defect?.description || "Defect detail unavailable").trim();
}

function taskText(
  defect: WorkOrderDefect,
  taskByDefectId: Record<string, WorkOrderAiPlanTask>,
  taskMapByDefectId: Record<string, any>,
) {
  const key = String(defect.id);
  const existingTask = taskMapByDefectId[key];
  const taskFromApi = existingTask?.task_text;
  if (Array.isArray(taskFromApi) && taskFromApi.length) {
    return String(taskFromApi[0] || "").trim();
  }
  if (typeof taskFromApi === "string" && taskFromApi.trim()) {
    return taskFromApi.trim();
  }
  return (
    taskByDefectId[key]?.task ||
    "Inspect and rectify the reported issue to the required fire-safety standard."
  );
}

function floorName(asset?: AssetDetail, fallback?: string | null) {
  return String(
    asset?.floor_name || asset?.floor || fallback || "Ground Floor",
  );
}

function assetReference(assetId: string, asset?: AssetDetail) {
  return asset?.asset_reference || asset?.name || assetId || "Unknown asset";
}

function severityBadge(severity: any) {
  const key = String(severity || "minor").toLowerCase();
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-tight",
        SEVERITY_STYLES[key] || SEVERITY_STYLES.minor,
      )}
    >
      {severityLabel(severity)} severity
    </Badge>
  );
}

function statusBadge(status: any) {
  const key = String(status || "pending").toLowerCase();
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-tight",
        STATUS_STYLES[key] || STATUS_STYLES.pending,
      )}
    >
      {statusLabel(status)}
    </Badge>
  );
}

export function JobAssign({ workOrderId, defects, focusedAssetId }: Props) {
  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const normalizedDefects = useMemo(() => defects || [], [defects]);

  useEffect(() => {
    if (!focusedAssetId) return;

    const matchingDefect = normalizedDefects.find(
      (defect) => String(defect?.asset || "").trim() === focusedAssetId,
    );

    if (matchingDefect) {
      setSelectedDefectId(String(matchingDefect.id));
    }
  }, [normalizedDefects, focusedAssetId]);

  const assetIds = useMemo(() => {
    return Array.from(
      new Set(
        normalizedDefects
          .map((defect) => String(defect?.asset || "").trim())
          .filter(Boolean),
      ),
    );
  }, [normalizedDefects]);

  const { data: assetsById = {} } = useQuery<Record<string, AssetDetail>>({
    queryKey: ["job-task-assets", workOrderId, assetIds.join(",")],
    queryFn: async () => {
      const results = await Promise.all(
        assetIds.map(async (id) => {
          try {
            return [id, await getAsset(id)] as const;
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

  const { data: planTasks = [] } = useQuery({
    queryKey: ["wo-plan-tasks", workOrderId],
    queryFn: async () => await generateWorkOrderPlanTasksAi(workOrderId),
    enabled: !!workOrderId && normalizedDefects.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const { data: existingTasks = [] } = useQuery({
    queryKey: ["work-order-tasks", workOrderId],
    queryFn: () => getTaskDetail(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const { data: existingTaskStatus = [] } = useQuery({
    queryKey: ["work-order-status", workOrderId],
    queryFn: async () => {
      const res = await getCommentDetails(workOrderId);
      return res || [];
    },
    enabled: !!workOrderId,
    retry: 1,
  });

  const taskByDefectId = useMemo(() => {
    const map: Record<string, WorkOrderAiPlanTask> = {};
    for (const task of planTasks) map[String(task.defect_id)] = task;
    return map;
  }, [planTasks]);

  const taskMapByDefectId = useMemo(() => {
    const map: Record<string, any> = {};
    const tasks = Array.isArray(existingTasks)
      ? existingTasks
      : (existingTasks as any)?.results || [];

    tasks.forEach((task: any) => {
      const ids = task.defect_ids ?? task.defects ?? [];
      ids.forEach((defectId: string) => {
        map[String(defectId)] = task;
      });
    });
    return map;
  }, [existingTasks]);

  const latestStatusByDefectId = useMemo(() => {
    const map: Record<string, any> = {};
    (existingTaskStatus as any[])?.forEach((item: any) => {
      item.defect_ids?.forEach((defectId: string) => {
        const existing = map[String(defectId)];
        if (!existing || Number(item.id) > Number(existing.id)) {
          map[String(defectId)] = item;
        }
      });
    });
    return map;
  }, [existingTaskStatus]);

  const groupedByFloor = useMemo(() => {
    const floorMap = new Map<
      string,
      {
        floor: string;
        assetGroups: Array<{
          assetId: string;
          asset?: AssetDetail;
          defects: WorkOrderDefect[];
        }>;
      }
    >();
    const assetMap = new Map<
      string,
      { asset?: AssetDetail; defects: WorkOrderDefect[] }
    >();

    normalizedDefects.forEach((defect) => {
      const assetId = String(defect?.asset || "unknown").trim() || "unknown";
      const current = assetMap.get(assetId) || {
        asset: assetsById[assetId],
        defects: [],
      };
      current.defects.push(defect);
      assetMap.set(assetId, current);
    });

    Array.from(assetMap.entries()).forEach(([assetId, group]) => {
      const label = floorName(group.asset);
      const floorGroup = floorMap.get(label) || {
        floor: label,
        assetGroups: [],
      };
      floorGroup.assetGroups.push({ assetId, ...group });
      floorMap.set(label, floorGroup);
    });

    return Array.from(floorMap.values());
  }, [assetsById, normalizedDefects]);

  const selectedDefect = useMemo(() => {
    return (
      normalizedDefects.find(
        (defect) => String(defect.id) === selectedDefectId,
      ) || null
    );
  }, [normalizedDefects, selectedDefectId]);

  const selectedAssetId = String(selectedDefect?.asset || "").trim();
  const selectedAsset = selectedAssetId
    ? assetsById[selectedAssetId]
    : undefined;
  const selectedFloor = floorName(selectedAsset);
  const selectedImageUrl = selectedDefect
    ? selectedDefect.before_photo_url ||
      `/api/work-orders/${workOrderId}/defects/${selectedDefect.id}/before-photo/`
    : "";

  if (!normalizedDefects.length) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        No defects found for this work order.
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {selectedDefect ? (
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{selectedDefect ? "Current Floor" : "Task Index"}</span>
                </div>
                <div className="mt-1 truncate text-xs font-black text-slate-950">
                  {selectedDefect ? selectedFloor : "Defective Assets"}
                </div>
              </div>
              <Badge className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[9px] font-black uppercase text-rose-700 hover:bg-rose-50">
                {normalizedDefects.length} Defect
                {normalizedDefects.length === 1 ? "" : "s"}
              </Badge>
            </div>
          </div>

          {selectedDefect ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full justify-center rounded-md border-slate-200 bg-white text-[11px] font-black"
                onClick={() => setSelectedDefectId(null)}
              >
                <ArrowLeft className="mr-2 h-3.5 w-3.5" />
                Back to Floor Assets Index
              </Button>

              <div className="space-y-3">
                {normalizedDefects
                  .filter(
                    (defect) =>
                      floorName(assetsById[String(defect.asset || "")]) ===
                      selectedFloor,
                  )
                  .map((defect) => {
                    const active =
                      String(defect.id) === String(selectedDefect.id);
                    const latestStatus =
                      latestStatusByDefectId[String(defect.id)];
                    return (
                      <button
                        key={defect.id}
                        type="button"
                        onClick={() => setSelectedDefectId(String(defect.id))}
                        className={cn(
                          "w-full rounded-lg border bg-white p-3 text-left shadow-sm transition",
                          active
                            ? "border-slate-950 bg-slate-50 ring-1 ring-slate-300"
                            : "border-slate-300 hover:border-slate-700 hover:bg-slate-50",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-800">
                            {defectCode(defect)}
                          </span>
                          {severityBadge(defect.severity)}
                        </div>
                        <div className="mt-4 flex justify-end">
                          {statusBadge(latestStatus?.status || defect.status)}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </>
          ) : (
            groupedByFloor.map((floorGroup) => (
              <div key={floorGroup.floor} className="space-y-3">
                <div className="rounded-md bg-slate-950 px-3 py-3 text-white">
                  <div className="flex items-center gap-2 text-[11px] font-black uppercase">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{floorGroup.floor}</span>
                    <span className="text-[9px] normal-case text-white/70">
                      {floorGroup.assetGroups.length} Active Asset
                    </span>
                  </div>
                </div>

                {floorGroup.assetGroups.map(
                  ({ assetId, asset, defects: assetDefects }) => {
                    const selectedAsset =
                      selectedAssetId && selectedAssetId === assetId;

                    return (
                      <button
                        key={assetId}
                        type="button"
                        onClick={() =>
                          setSelectedDefectId(String(assetDefects[0]?.id || ""))
                        }
                        className={cn(
                          "w-full rounded-lg border p-3 text-left shadow-sm transition",
                          selectedAsset
                            ? "border-slate-950 bg-slate-50 ring-1 ring-slate-300"
                            : "border-slate-300 bg-white hover:border-slate-700 hover:bg-slate-50",
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="inline-flex rounded bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-900">
                              {assetReference(assetId, asset)}
                            </div>
                            <div className="mt-3 truncate text-xs font-black text-slate-950">
                              {asset?.name || "Unknown asset"}
                            </div>
                          </div>
                          <Badge className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[9px] font-black text-rose-700 hover:bg-rose-50">
                            {assetDefects.length} Defect
                            {assetDefects.length === 1 ? "" : "s"}
                          </Badge>
                        </div>
                      </button>
                    );
                  },
                )}
              </div>
            ))
          )}
        </aside>

        <section>
          {selectedDefect ? (
            <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
              <CardContent className="p-0">
                <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-4">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto px-0 text-[11px] font-black text-slate-950 hover:bg-transparent"
                    onClick={() => setSelectedDefectId(null)}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Defects Directory ({selectedFloor})
                  </Button>
                  <div className="rounded bg-slate-100 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-slate-500">
                    Defect Details Console
                  </div>
                </div>

                <div className="grid gap-4 p-4 md:grid-cols-[130px_minmax(0,1fr)]">
                  <div className="h-36 overflow-hidden rounded-lg bg-slate-100">
                    {selectedImageUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            url: selectedImageUrl,
                            title: defectDescription(selectedDefect),
                          })
                        }
                        className="h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                      >
                        <img
                          src={selectedImageUrl}
                          alt={defectDescription(selectedDefect)}
                          className="h-full w-full object-cover transition hover:scale-105"
                        />
                      </button>
                    ) : (
                      <div className="grid h-full place-items-center text-slate-400">
                        <ImageIcon className="h-7 w-7" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-black text-slate-950">
                          Defect
                        </h3>
                        {severityBadge(selectedDefect.severity)}
                      </div>
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                        {defectDescription(selectedDefect)}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3 text-xs font-semibold text-slate-500">
                        <span>
                          Associated Asset:{" "}
                          <strong className="text-slate-950">
                            {assetReference(selectedAssetId, selectedAsset)}
                          </strong>
                        </span>
                        <span>
                          Defect ID:{" "}
                          <strong className="text-slate-950">
                            {defectCode(selectedDefect)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 text-sm font-black text-slate-950">
                        Task
                      </h3>
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                        {taskText(
                          selectedDefect,
                          taskByDefectId,
                          taskMapByDefectId,
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
              <CardContent className="p-0">
                <div className="border-b border-slate-100 px-4 py-4">
                  <h2 className="inline-flex items-center gap-2 text-sm font-black text-slate-950">
                    <MapPin className="h-4 w-4" />
                    Logged Defects Index ({groupedByFloor[0]?.floor || "Floor"})
                  </h2>
                  <p className="mt-1 text-[11px] font-semibold text-slate-400">
                    Operational list view of building defect issues. Click any
                    row to configure dispatch and task status.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[800px]">
                    <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                      <div className="col-span-2">Defect</div>
                      <div className="col-span-2">Severity</div>
                      <div className="col-span-2">Asset ID</div>
                      <div className="col-span-4">Defect Description</div>
                      <div className="col-span-2">Status</div>
                    </div>

                    {normalizedDefects.map((defect) => {
                      const assetId = String(defect.asset || "").trim();
                      const asset = assetId ? assetsById[assetId] : undefined;
                      const latestStatus =
                        latestStatusByDefectId[String(defect.id)];
                      return (
                        <button
                          key={defect.id}
                          type="button"
                          onClick={() => setSelectedDefectId(String(defect.id))}
                          className="grid w-full grid-cols-12 items-center border-b border-slate-100 px-4 py-4 text-left text-xs transition last:border-b-0 hover:bg-slate-50"
                        >
                          <div className="col-span-2">
                            <span className="rounded bg-slate-100 px-2 py-1 font-black text-slate-950">
                              {defectCode(defect)}
                            </span>
                          </div>
                          <div className="col-span-2">
                            {severityBadge(defect.severity)}
                          </div>
                          <div className="col-span-2 min-w-0">
                            <div className="truncate font-black text-slate-950">
                              {assetReference(assetId, asset)}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-500">
                              Asset
                            </div>
                          </div>
                          <div className="col-span-4 truncate font-semibold text-slate-500">
                            {defectDescription(defect)}
                          </div>
                          <div className="col-span-2">
                            {statusBadge(latestStatus?.status || defect.status)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      <ImagePreviewDialog
        open={!!previewImage}
        onOpenChange={(open) => {
          if (!open) setPreviewImage(null);
        }}
        imageUrl={previewImage?.url}
        title={previewImage?.title || "Defect photo"}
        imageClassName="object-contain"
      />
    </>
  );
}
