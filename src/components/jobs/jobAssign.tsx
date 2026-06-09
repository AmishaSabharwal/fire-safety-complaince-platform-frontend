import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronDown,
  Image as ImageIcon,
  MapPin,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ImagePreviewDialog } from "@/components/common/ImagePreviewDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getAsset, type AssetDetail } from "@/services/assets";
import {
  generateWorkOrderPlanTasksAi,
  type WorkOrderAiPlanTask,
  type WorkOrderDefect,
} from "@/services/workOrders";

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

function defectCode(defect: WorkOrderDefect) {
  const sourceCode = String(
    (defect as any)?.source_defect_id ||
      (defect as any)?.defect_id ||
      defect?.id ||
      "",
  ).trim();
  return sourceCode.toUpperCase();
}

function severityLabel(value: any) {
  return String(value || "minor").replace(/_/g, " ");
}

function defectDescription(defect?: WorkOrderDefect | null) {
  return String(defect?.description || "Defect detail unavailable").trim();
}

function defectRectification(defect?: WorkOrderDefect | null) {
  const value =
    (defect as any)?.rectification ||
    (defect as any)?.rectifications ||
    (defect as any)?.remediation_action ||
    (defect as any)?.remedial_action ||
    (defect as any)?.recommended_action ||
    (defect as any)?.action_required;

  if (Array.isArray(value)) {
    return (
      value
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .join("\n") || "No rectification details available."
    );
  }

  return String(value || "").trim() || "No rectification details available.";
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

function assetImageUrl(asset?: AssetDetail) {
  return asset?.image_url || asset?.image_file || "";
}

function defectImageUrl(workOrderId: string, defect: WorkOrderDefect) {
  return (
    defect.before_photo_url ||
    `/api/work-orders/${workOrderId}/defects/${defect.id}/before-photo/`
  );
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

export function JobAssign({ workOrderId, defects, focusedAssetId }: Props) {
  const [selectedAssetGroupId, setSelectedAssetGroupId] = useState<
    string | null
  >(null);
  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
  const [selectedFloorName, setSelectedFloorName] = useState<string | null>(
    null,
  );
  const [selectedAssetFilter, setSelectedAssetFilter] = useState("all");
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const normalizedDefects = useMemo(() => defects || [], [defects]);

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

  useEffect(() => {
    if (!focusedAssetId) return;

    const matchingDefect = normalizedDefects.find(
      (defect) => String(defect?.asset || "").trim() === focusedAssetId,
    );

    if (matchingDefect) {
      setSelectedAssetGroupId(String(matchingDefect.asset || "").trim());
      setSelectedDefectId(null);
      setSelectedFloorName(
        floorName(assetsById[String(matchingDefect.asset || "")]),
      );
    }
  }, [assetsById, normalizedDefects, focusedAssetId]);

  const { data: planTasks = [] } = useQuery({
    queryKey: ["wo-plan-tasks-ai", workOrderId],
    queryFn: async () => await generateWorkOrderPlanTasksAi(workOrderId),
    enabled: !!workOrderId && normalizedDefects.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const taskByDefectId = useMemo(() => {
    const map: Record<string, WorkOrderAiPlanTask> = {};
    for (const task of planTasks) map[String(task.defect_id)] = task;
    return map;
  }, [planTasks]);

  const taskMapByDefectId = useMemo<Record<string, any>>(() => ({}), []);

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
  const assetFilterOptions = useMemo(() => {
    return groupedByFloor.flatMap((floorGroup) =>
      floorGroup.assetGroups.map((assetGroup) => ({
        ...assetGroup,
        floor: floorGroup.floor,
        label: assetReference(assetGroup.assetId, assetGroup.asset),
      })),
    );
  }, [groupedByFloor]);

  const filteredAssetGroups = useMemo(() => {
    return assetFilterOptions.filter((assetGroup) => {
      if (selectedFloorName && assetGroup.floor !== selectedFloorName) {
        return false;
      }
      if (
        selectedAssetFilter !== "all" &&
        assetGroup.assetId !== selectedAssetFilter
      ) {
        return false;
      }
      return true;
    });
  }, [assetFilterOptions, selectedAssetFilter, selectedFloorName]);

  const selectedAssetGroup =
    assetFilterOptions.find(
      (assetGroup) => assetGroup.assetId === selectedAssetGroupId,
    ) || null;
  const selectedAssetGroupLabel = selectedAssetGroup
    ? assetReference(selectedAssetGroup.assetId, selectedAssetGroup.asset)
    : "";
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
      <div>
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
                  Back to {selectedAssetGroupLabel || "Defects Directory"}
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
                      Rectification
                    </h3>
                    <div className="whitespace-pre-line rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                      {defectRectification(selectedDefect)}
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
                <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                  <div>
                    <h2 className="inline-flex items-center gap-2 text-sm font-black text-slate-950">
                      <MapPin className="h-4 w-4" />
                      Assets With Defects
                    </h2>
                    <p className="mt-1 text-[11px] font-semibold text-slate-400">
                      Filter assets and expand a row to view all defects and
                      tasks.
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 xl:w-[500px]">
                    <div>
                      <label className="mb-1 block text-[10px] font-black uppercase tracking-wide text-slate-400">
                        Floor
                      </label>
                      <Select
                        value={selectedFloorName || "all"}
                        onValueChange={(value) => {
                          setSelectedFloorName(value === "all" ? null : value);
                          setSelectedAssetFilter("all");
                          setSelectedAssetGroupId(null);
                          setSelectedDefectId(null);
                        }}
                      >
                        <SelectTrigger className="h-9 border-slate-300 text-xs font-bold">
                          <SelectValue placeholder="All floors" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All floors</SelectItem>
                          {groupedByFloor.map((floorGroup) => (
                            <SelectItem
                              key={floorGroup.floor}
                              value={floorGroup.floor}
                            >
                              {floorGroup.floor}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] font-black uppercase tracking-wide text-slate-400">
                        Asset
                      </label>
                      <Select
                        value={selectedAssetFilter}
                        onValueChange={(value) => {
                          setSelectedAssetFilter(value);
                          setSelectedAssetGroupId(
                            value === "all" ? null : value,
                          );
                          setSelectedDefectId(null);
                        }}
                      >
                        <SelectTrigger className="h-9 border-slate-300 text-xs font-bold">
                          <SelectValue placeholder="All assets" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All assets</SelectItem>
                          {assetFilterOptions
                            .filter(
                              (assetGroup) =>
                                !selectedFloorName ||
                                assetGroup.floor === selectedFloorName,
                            )
                            .map((assetGroup) => (
                              <SelectItem
                                key={assetGroup.assetId}
                                value={assetGroup.assetId}
                              >
                                {assetGroup.label}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4">
                {!!filteredAssetGroups.length && (
                  <div className="w-full overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
                    {filteredAssetGroups.map(
                      ({ assetId, asset, defects: assetDefects, floor }) => {
                        const selectedAsset =
                          selectedAssetGroupId === assetId ||
                          (selectedAssetId && selectedAssetId === assetId);
                        const imageUrl = assetImageUrl(asset);
                        const expanded = selectedAssetGroupId === assetId;

                        return (
                          <div
                            key={assetId}
                            className="border-b border-slate-200 last:border-b-0"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAssetGroupId(
                                  expanded ? null : assetId,
                                );
                                setSelectedDefectId(null);
                              }}
                              aria-expanded={expanded}
                              className={cn(
                                "flex min-h-[72px] w-full items-center justify-between gap-4 px-4 py-3 text-left transition",
                                selectedAsset
                                  ? "bg-slate-50 ring-1 ring-inset ring-slate-950"
                                  : "bg-white hover:bg-slate-50",
                              )}
                            >
                              <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-[72px_180px_minmax(0,1fr)_180px] md:items-center">
                                <div className="h-14 w-14 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                                  {imageUrl ? (
                                    <img
                                      src={imageUrl}
                                      alt={assetReference(assetId, asset)}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="grid h-full w-full place-items-center text-slate-400">
                                      <ImageIcon className="h-5 w-5" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                                    Asset
                                  </div>
                                  <div className="mt-1 inline-flex rounded bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-900">
                                    {assetReference(assetId, asset)}
                                  </div>
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                                    Name
                                  </div>
                                  <div className="mt-1 truncate text-xs font-black text-slate-950">
                                    {asset?.name || "Unknown asset"}
                                  </div>
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                                    Type / Floor
                                  </div>
                                  <div className="mt-1 truncate text-xs font-semibold capitalize text-slate-600">
                                    {String(
                                      asset?.asset_type || "Asset",
                                    ).replace(/_/g, " ")}
                                  </div>
                                  <div className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    {floor}
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-3">
                                <Badge className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[9px] font-black text-rose-700 hover:bg-rose-50">
                                  {assetDefects.length} Defect
                                  {assetDefects.length === 1 ? "" : "s"}
                                </Badge>
                                <span className="grid h-8 w-8 place-items-center rounded-full border border-slate-300 bg-white text-slate-950">
                                  <ChevronDown
                                    className={cn(
                                      "h-4 w-4 transition-transform",
                                      expanded && "rotate-180",
                                    )}
                                  />
                                </span>
                              </div>
                            </button>

                            {expanded && (
                              <div className="space-y-4 border-t border-slate-200 bg-slate-50 p-4">
                                {assetDefects.map((defect) => {
                                  const imageUrl = defectImageUrl(
                                    workOrderId,
                                    defect,
                                  );

                                  return (
                                    <div
                                      key={defect.id}
                                      className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-[130px_minmax(0,1fr)]"
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({
                                            url: imageUrl,
                                            title: defectDescription(defect),
                                          })
                                        }
                                        className="h-32 overflow-hidden rounded-lg bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                                      >
                                        {imageUrl ? (
                                          <img
                                            src={imageUrl}
                                            alt={defectDescription(defect)}
                                            className="h-full w-full object-cover transition hover:scale-105"
                                          />
                                        ) : (
                                          <div className="grid h-full place-items-center text-slate-400">
                                            <ImageIcon className="h-7 w-7" />
                                          </div>
                                        )}
                                      </button>

                                      <div className="space-y-4">
                                        <div>
                                          <div className="mb-2 flex items-center justify-between gap-3">
                                            <h3 className="text-sm font-black text-slate-950">
                                              Defect
                                            </h3>
                                            {severityBadge(defect.severity)}
                                          </div>
                                          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                                            {defectDescription(defect)}
                                          </div>
                                          <div className="mt-2 text-xs font-semibold text-slate-500">
                                            Defect ID:{" "}
                                            <strong className="text-slate-950">
                                              {defectCode(defect)}
                                            </strong>
                                          </div>
                                        </div>

                                        <div>
                                          <h3 className="mb-2 text-sm font-black text-slate-950">
                                            Rectification
                                          </h3>
                                          <div className="whitespace-pre-line rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                                            {defectRectification(defect)}
                                          </div>
                                        </div>

                                        <div>
                                          <h3 className="mb-2 text-sm font-black text-slate-950">
                                            Task
                                          </h3>
                                          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                                            {taskText(
                                              defect,
                                              taskByDefectId,
                                              taskMapByDefectId,
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      },
                    )}
                  </div>
                )}

                {!filteredAssetGroups.length && (
                  <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                    No matching defective assets found.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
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
