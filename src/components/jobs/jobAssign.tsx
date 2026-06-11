import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  CheckCircle2,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ImagePreviewDialog } from "@/components/common/ImagePreviewDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { getAsset, type AssetDetail } from "@/services/assets";
import { uploadFile } from "@/services/files";
import {
  addWorkOrderDocument,
  completeWorkOrderDefect,
  generateWorkOrderPlanTasksAi,
  updateWorkOrder,
  updateWorkOrderDefect,
  type WorkOrderAiPlanTask,
  type WorkOrderDefect,
} from "@/services/workOrders";
import { useAuth } from "@/hooks/useAuth";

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
  workOrderStatus?: string;
  defects: WorkOrderDefect[];
  members: Members[];
  focusedAssetId?: string | null;
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: "border-red-200 bg-red-50 text-red-700",
  major: "border-orange-200 bg-orange-50 text-orange-700",
  minor: "border-sky-200 bg-sky-50 text-sky-700",
};
const COMPLETION_MARKER = "[TASK COMPLETION]";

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

function statusKey(value: any) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function defectState(defect: WorkOrderDefect) {
  const status = statusKey(defect.status);
  return {
    completed: status === "completed",
    verified: status === "verified",
    done: status === "completed" || status === "verified",
  };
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

function completionReport(defect?: WorkOrderDefect | null) {
  const notes = String(defect?.notes || "");
  const markerIndex = notes.lastIndexOf(COMPLETION_MARKER);
  if (markerIndex < 0 && !defect?.after_photo_url) return null;

  const lines = (
    markerIndex >= 0 ? notes.slice(markerIndex + COMPLETION_MARKER.length) : ""
  )
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const imageLine = lines.find((line) => /^after images:/i.test(line));
  const details = lines
    .filter((line) => !/^after images:/i.test(line))
    .join("\n")
    .trim();
  const images = imageLine?.replace(/^after images:/i, "").split(",") || [];
  const imageUrls = Array.from(
    new Set(
      [defect?.after_photo_url, ...images.map((url) => url.trim())].filter(
        Boolean,
      ) as string[],
    ),
  );

  return details || imageUrls.length ? { details, imageUrls } : null;
}

function completionDetails(notes: string, imageUrls: string[]) {
  return [
    COMPLETION_MARKER,
    notes.trim(),
    imageUrls.length ? `After images: ${imageUrls.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function apiErrorMessage(err: any, fallback: string) {
  const data = err?.data;
  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    const first = Object.values(data)[0] as any;
    if (Array.isArray(first)) return String(first[0] || fallback);
    if (first) return String(first);
  }
  return err?.message || fallback;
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

function SelectedCompletionImage({
  file,
  disabled,
  onReview,
  onRemove,
}: {
  file: File;
  disabled: boolean;
  onReview: () => void;
  onRemove: () => void;
}) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-md border border-slate-200 bg-white p-2">
      <button
        type="button"
        className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
        disabled={disabled}
        onClick={onReview}
        title="Review image"
      >
        <img src={url} alt={file.name} className="h-full w-full object-cover" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-bold text-slate-900">
          {file.name}
        </div>
        <button
          type="button"
          className="mt-1 text-[11px] font-black text-slate-500 hover:text-slate-950"
          disabled={disabled}
          onClick={onReview}
        >
          Review
        </button>
      </div>
      <button
        type="button"
        className="grid h-7 w-7 shrink-0 place-items-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950"
        disabled={disabled}
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function JobAssign({
  workOrderId,
  workOrderStatus,
  defects,
  focusedAssetId,
}: Props) {
  const queryClient = useQueryClient();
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
    objectUrl?: boolean;
  } | null>(null);
  const [completionDefect, setCompletionDefect] =
    useState<WorkOrderDefect | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionImages, setCompletionImages] = useState<File[]>([]);
  const [completionUi, setCompletionUi] = useState<
    Record<string, { collapsed?: boolean; images?: boolean }>
  >({});

  const normalizedDefects = useMemo(() => defects || [], [defects]);
  const { hasRole } = useAuth();
  const canCompleteTasks =
    ["in_progress", "started", "job_started"].includes(
      statusKey(workOrderStatus),
    ) && hasRole("site_team");
  const canApproveWorkOrder = hasRole("contractor") || hasRole("admin");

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
  const completionTask = completionDefect
    ? taskText(completionDefect, taskByDefectId, taskMapByDefectId)
    : "";

  const closePreview = () => {
    if (previewImage?.objectUrl) URL.revokeObjectURL(previewImage.url);
    setPreviewImage(null);
  };
  const resetCompletionModal = () => {
    setCompletionDefect(null);
    setCompletionNotes("");
    setCompletionImages([]);
  };
  const reviewCompletionImage = (file: File) => {
    if (previewImage?.objectUrl) URL.revokeObjectURL(previewImage.url);
    setPreviewImage({
      url: URL.createObjectURL(file),
      title: file.name,
      objectUrl: true,
    });
  };
  const invalidateJob = async (lists = false) => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["work-order-details", workOrderId, "defects"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["work-order-details", workOrderId],
      }),
      ...(lists
        ? [
            queryClient.invalidateQueries({ queryKey: ["jobs-list"] }),
            queryClient.invalidateQueries({ queryKey: ["work-orders-list"] }),
          ]
        : []),
    ]);
  };
  const toggleCompletionUi = (defectId: string, key: "collapsed" | "images") =>
    setCompletionUi((current) => ({
      ...current,
      [defectId]: {
        ...current[defectId],
        [key]: !current[defectId]?.[key],
      },
    }));

  const completeTaskMutation = useMutation({
    mutationFn: async () => {
      if (!completionDefect) throw new Error("Select a task to complete");
      if (!completionNotes.trim()) {
        throw new Error("Enter details of the work completed");
      }
      try {
        return await completeWorkOrderDefect(workOrderId, completionDefect.id, {
          details: completionNotes,
          images: completionImages,
        });
      } catch (err: any) {
        if (![404, 405].includes(Number(err?.status))) throw err;

        const uploaded = await Promise.all(
          completionImages.map((file) => uploadFile(file, "survey_photo")),
        );
        const imageUrls = uploaded
          .map((file) => String(file.file_url || "").trim())
          .filter(Boolean);
        await Promise.all(
          uploaded.map((file, index) =>
            addWorkOrderDocument(workOrderId, {
              document_type: "photo_evidence",
              file_url: file.file_url,
              file_name:
                file.original_name ||
                completionImages[index]?.name ||
                `After image ${index + 1}`,
            }),
          ),
        );
        const notes = [
          String(completionDefect.notes || "").trim(),
          completionDetails(completionNotes, imageUrls),
        ]
          .filter(Boolean)
          .join("\n\n");
        return await updateWorkOrderDefect(workOrderId, completionDefect.id, {
          status: "completed",
          notes,
          after_photo_url: imageUrls[0] || completionDefect.after_photo_url,
        });
      }
    },
    onSuccess: async () => {
      await invalidateJob();
      toast.success("Task completed");
      resetCompletionModal();
    },
    onError: (err: any) => {
      toast.error(apiErrorMessage(err, "Failed to complete task"));
    },
  });

  const approveTaskMutation = useMutation({
    mutationFn: async (defect: WorkOrderDefect) => {
      const updatedDefect = await updateWorkOrderDefect(
        workOrderId,
        defect.id,
        {
          status: "verified",
        },
      );
      const allVerified = normalizedDefects.every((item) =>
        String(item.id) === String(defect.id)
          ? true
          : defectState(item).verified,
      );
      if (
        allVerified &&
        normalizedDefects.length > 0 &&
        String(workOrderStatus || "") === "in_progress"
      ) {
        await updateWorkOrder(workOrderId, { status: "completed" });
      }
      return updatedDefect;
    },
    onSuccess: async () => {
      await invalidateJob(true);
      toast.success("Task approved");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to approve task");
    },
  });

  const openCompletionModal = (defect: WorkOrderDefect) => {
    setCompletionDefect(defect);
    setCompletionNotes("");
    setCompletionImages([]);
  };

  const CompleteTaskButton = ({ defect }: { defect: WorkOrderDefect }) => {
    const { completed, verified, done } = defectState(defect);
    return (
      <Button
        type="button"
        size="sm"
        variant={done ? "outline" : "default"}
        className={cn(
          "h-8 shrink-0 gap-2 px-3 text-[11px] font-black",
          done
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50"
            : "bg-slate-950 text-white hover:bg-slate-800",
        )}
        disabled={!canCompleteTasks || done}
        title={
          canCompleteTasks
            ? done
              ? "Task already completed"
              : "Complete task"
            : "Start the job to complete tasks"
        }
        onClick={() => openCompletionModal(defect)}
      >
        <CheckCircle2 className="h-4 w-4" />
        {verified ? "Verified" : completed ? "Completed" : "Complete"}
      </Button>
    );
  };

  const CompletionReportSection = ({ defect }: { defect: WorkOrderDefect }) => {
    const report = completionReport(defect);
    if (!report) return null;

    const { completed, verified } = defectState(defect);
    const reportKey = String(defect.id);
    const ui = completionUi[reportKey] || {};
    const collapsed = !!ui.collapsed;
    const showAllImages = !!ui.images;
    const visibleImages = showAllImages
      ? report.imageUrls
      : report.imageUrls.slice(0, 2);
    const hiddenImageCount = Math.max(report.imageUrls.length - 2, 0);
    const approving =
      approveTaskMutation.isPending &&
      String(
        (approveTaskMutation.variables as WorkOrderDefect | undefined)?.id,
      ) === reportKey;

    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
        <div
          className={cn(
            "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
            !collapsed && "mb-3",
          )}
        >
          <h3 className="flex items-center gap-2 text-sm font-black text-emerald-950">
            <ShieldCheck className="h-4 w-4" />
            Completion Report
          </h3>
          <div className="flex items-center gap-2">
            {verified ? (
              <Badge className="w-fit gap-2 rounded-md bg-emerald-100 px-3 py-1 text-[11px] font-black text-emerald-800 hover:bg-emerald-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                Approved
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                className="w-fit gap-2 bg-emerald-700 text-white hover:bg-emerald-800"
                disabled={!completed || approving}
                onClick={() => approveTaskMutation.mutate(defect)}
              >
                <ShieldCheck className="h-4 w-4" />
                {approving ? "Approving..." : "Approve"}
              </Button>
            )}
            <button
              type="button"
              className="grid h-8 w-8 place-items-center rounded-full border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              aria-label={
                collapsed ? "Open completion report" : "Close completion report"
              }
              aria-expanded={!collapsed}
              onClick={() => toggleCompletionUi(reportKey, "collapsed")}
            >
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  collapsed && "-rotate-90",
                )}
              />
            </button>
          </div>
        </div>

        {!collapsed && (
          <>
            {!!report.details && (
              <div className="whitespace-pre-line rounded-md border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800">
                {report.details}
              </div>
            )}
            {!!report.imageUrls.length && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {visibleImages.map((url, index) => (
                  <button
                    key={`${url}-${index}`}
                    type="button"
                    className="h-14 w-14 overflow-hidden rounded-md border border-emerald-200 bg-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                    onClick={() =>
                      setPreviewImage({
                        url,
                        title: `After image ${index + 1}`,
                      })
                    }
                  >
                    <img
                      src={url}
                      alt={`After image ${index + 1}`}
                      className="h-full w-full object-cover transition hover:scale-105"
                    />
                  </button>
                ))}
                {hiddenImageCount > 0 && (
                  <button
                    type="button"
                    className={cn(
                      "rounded-md border border-emerald-200 bg-white px-3 text-xs font-black text-emerald-800 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                      showAllImages
                        ? "h-8"
                        : "grid h-14 min-w-14 place-items-center shadow-sm",
                    )}
                    onClick={() => toggleCompletionUi(reportKey, "images")}
                  >
                    {showAllImages ? "Show less" : `+${hiddenImageCount} more`}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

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
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-black text-slate-950">
                        Task
                      </h3>
                      {canCompleteTasks && !canApproveWorkOrder && (
                        <CompleteTaskButton defect={selectedDefect} />
                      )}
                    </div>
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                      {taskText(
                        selectedDefect,
                        taskByDefectId,
                        taskMapByDefectId,
                      )}
                    </div>
                  </div>

                  <CompletionReportSection defect={selectedDefect} />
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
                                          <div className="mb-2 flex items-center justify-between gap-3">
                                            <h3 className="text-sm font-black text-slate-950">
                                              Task
                                            </h3>
                                            {canCompleteTasks &&
                                              !canApproveWorkOrder && (
                                                <CompleteTaskButton
                                                  defect={defect}
                                                />
                                              )}
                                          </div>
                                          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                                            {taskText(
                                              defect,
                                              taskByDefectId,
                                              taskMapByDefectId,
                                            )}
                                          </div>
                                        </div>
                                        {canApproveWorkOrder && (
                                          <CompletionReportSection
                                            defect={defect}
                                          />
                                        )}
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
          if (!open) closePreview();
        }}
        imageUrl={previewImage?.url}
        title={previewImage?.title || "Defect photo"}
        imageClassName="object-contain"
      />

      <Dialog
        open={!!completionDefect}
        onOpenChange={(open) => {
          if (!open && !completeTaskMutation.isPending) resetCompletionModal();
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Complete Task</DialogTitle>
            <DialogDescription>
              Add after images and the work details for this task.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                Task
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-900">
                {completionTask || "Task detail unavailable."}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-black text-slate-950">
                After Images
              </label>
              <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:bg-slate-100">
                <Upload className="mb-2 h-5 w-5 text-slate-500" />
                <span className="text-xs font-bold text-slate-950">
                  Choose one or more images
                </span>
                <span className="mt-1 text-[11px] font-medium text-slate-500">
                  JPG, PNG, or other image evidence
                </span>
                <Input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  disabled={completeTaskMutation.isPending}
                  onChange={(event) => {
                    setCompletionImages(
                      Array.from(event.target.files || []).filter((file) =>
                        file.type.startsWith("image/"),
                      ),
                    );
                    event.currentTarget.value = "";
                  }}
                />
              </label>
              {!!completionImages.length && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {completionImages.map((file, index) => (
                    <SelectedCompletionImage
                      key={`${file.name}-${file.size}-${index}`}
                      file={file}
                      disabled={completeTaskMutation.isPending}
                      onReview={() => reviewCompletionImage(file)}
                      onRemove={() =>
                        setCompletionImages((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="completion-notes"
                className="mb-2 block text-xs font-black text-slate-950"
              >
                Details
              </label>
              <Textarea
                id="completion-notes"
                value={completionNotes}
                disabled={completeTaskMutation.isPending}
                className="min-h-32 resize-none text-sm"
                placeholder="Enter what was done to solve this task."
                onChange={(event) => setCompletionNotes(event.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={completeTaskMutation.isPending}
              onClick={resetCompletionModal}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-slate-950 text-white hover:bg-slate-800"
              disabled={
                completeTaskMutation.isPending || !completionNotes.trim()
              }
              onClick={() => completeTaskMutation.mutate()}
            >
              {completeTaskMutation.isPending ? "Saving..." : "Save Completion"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
