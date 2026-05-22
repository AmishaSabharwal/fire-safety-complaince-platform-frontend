import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { toast } from "../ui/sonner";
import {
  createTask,
  getCommentDetails,
  getTaskDetail,
  updateTaskStatus,
} from "@/services/tasks";
import { Input } from "../ui/input";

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
  return (
    taskByDefectId[String(defect.id)]?.task ||
    "Inspect and rectify the reported issue."
  );
}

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
};

export function JobAssign({ workOrderId, defects, members }: Props) {
    const queryClient = useQueryClient();
    const [showUnassigned, setShowUnassigned] = useState(true);
    const [showAssigned, setShowAssigned] = useState(true);

    const [selectedDefects, setSelectedDefects] = useState<string[]>([]);
    const [selectedMember, setSelectedMember] = useState("");
    const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

  // All keyed by defectKey = String(defect.id)
  const [taskStatus, setTaskStatus] = useState<Record<string, string>>({});
  const [taskComments, setTaskComments] = useState<Record<string, string>>({});
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [assignedMembers, setAssignedMembers] = useState<
    Record<string, string>
  >({});

  const { data: planTasks = [] } = useQuery({
    queryKey: ["wo-plan-tasks", workOrderId],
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

  const { data: existingTasks = [] } = useQuery({
    queryKey: ["work-order-tasks", workOrderId],
    queryFn: () => getTaskDetail(workOrderId),
    enabled: !!workOrderId,
  });

  // FIX 1: use defect_ids (not defects) to match API response
  const taskMapByDefectId = useMemo(() => {
    const map: Record<string, any> = {};
    const tasks = Array.isArray(existingTasks)
      ? existingTasks
      : existingTasks?.results || [];

    tasks.forEach((task: any) => {
      const ids = task.defect_ids ?? task.defects ?? [];
      ids.forEach((defectId: string) => {
        map[String(defectId)] = task;
      });
    });
    return map;
  }, [existingTasks]);

  const isDefectAssigned = (defect: any) =>
    Boolean(taskMapByDefectId[String(defect.id)]);

  const { data: existingTasksStatus = [] } = useQuery({
    queryKey: ["work-order-status", workOrderId],
    queryFn: async () => {
      const res = await getCommentDetails(workOrderId);
      return res || [];
    },
    enabled: !!workOrderId,
  });

  // FIX 2: use numeric id comparison (higher id = latest) instead of date string parsing
  const latestTaskStatusMap = useMemo(() => {
    const map: Record<string, any> = {};
    existingTasksStatus?.forEach((item: any) => {
      item.defect_ids?.forEach((defectId: string) => {
        const existing = map[defectId];
        if (!existing || item.id > existing.id) {
          map[defectId] = item;
        }
      });
    });
    return map;
  }, [existingTasksStatus]);

  const handleAssign = async () => {
    try {
      setIsSaving(true);

      const groupedAssignments: Record<string, string[]> = {};
      Object.entries(assignedMembers).forEach(([defectId, memberId]) => {
        if (!memberId) return;
        if (!groupedAssignments[memberId]) groupedAssignments[memberId] = [];
        groupedAssignments[memberId].push(defectId);
      });

      const assignmentEntries = Object.entries(groupedAssignments);
      if (!assignmentEntries.length) {
        toast.error("Please assign at least one task");
        return;
      }

      for (const [memberId, defectIds] of assignmentEntries) {
        await createTask(workOrderId, {
          assigned_to: memberId,
          defect_ids: defectIds,
        });
      }

      toast.success("Tasks assigned successfully");
      window.location.reload();
    } catch (error: any) {
      toast.error(error?.message || "Failed to assign tasks");
    } finally {
      setIsSaving(false);
    }
  };

  // FIX 3: use defectKey consistently everywhere
  const handleStatusUpdate = async (defect: any) => {
    const defectKey = String(defect.id);

    try {
      const assignedTask = taskMapByDefectId[defectKey];
      const taskId = assignedTask?.id;

      if (!taskId) {
        toast.error("Task id missing");
        return;
      }

      setUpdatingTaskId(defectKey);

      // FIX 4: defectKey used consistently — taskStatus and taskComments both keyed by defectKey
      const latestStatus = latestTaskStatusMap[defectKey];
      const newStatus =
        taskStatus[defectKey] ?? latestStatus?.status ?? "pending";
      const newComment = taskComments[defectKey] || "";

      await updateTaskStatus(workOrderId, {
        task_id: taskId,
        status: newStatus,
        comment: newComment,
      });

      // FIX 5: invalidate query so UI updates without full page reload
      await queryClient.invalidateQueries({
        queryKey: ["work-order-status", workOrderId],
      });

      // Clear local state for this defect after successful update
      setTaskStatus((prev) => {
        const next = { ...prev };
        delete next[defectKey];
        return next;
      });
      setTaskComments((prev) => {
        const next = { ...prev };
        delete next[defectKey];
        return next;
      });

      toast.success("Task updated");
      window.location.reload();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update task");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  if (!defects.length)
    return <div className="p-6 text-sm text-gray-500">No defects found.</div>;

  return (
    <div className="space-y-4">
      {assetIds.map((assetId) => {
        const asset = assetsById[assetId];
        const defectsForAsset = defectsByAssetId[assetId] || [];
        const isExpanded = expandedAssetId === assetId;

        const imageDefectId = defectsForAsset[0]?.id
          ? String(defectsForAsset[0].id)
          : "";
        const stableDefectImageUrl = imageDefectId
          ? `/api/work-orders/${workOrderId}/defects/${imageDefectId}/before-photo/`
          : null;
        const fallbackAssetDefectImageUrl =
          (asset as any)?.defect_image_url || null;
        const imageUrl = stableDefectImageUrl || fallbackAssetDefectImageUrl;

        const hasUnassignedDefects = defectsForAsset.some(
          (defect) => !taskMapByDefectId[String(defect.id)],
        );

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
                                <div className="lg:col-span-10 p-4 space-y-6">
                                    {(() => {
                                        const unassignedDefects = defectsForAsset.filter(
                                            (d) => !taskMapByDefectId[String(d.id)]
                                        );

                                        const assignedDefects = defectsForAsset.filter((d) =>
                                            taskMapByDefectId[String(d.id)]
                                        );

                                        return (
                                            <div className="space-y-6">

                                                {/* ===================================================== */}
                                                {/* UNASSIGNED TASKS */}
                                                {/* ===================================================== */}
                                                {unassignedDefects.length > 0 && (
                                                    <div className="rounded-2xl border overflow-hidden">
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowUnassigned((p) => !p)}
                                                            className="w-full flex items-center justify-between bg-gray-50 px-5 py-4 border-b"
                                                        >
                                                            <div>
                                                                <h3 className="text-sm font-bold text-gray-900">
                                                                    Unassigned Tasks
                                                                </h3>

                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    {unassignedDefects.length} remaining
                                                                </p>
                                                            </div>

                                                            <ChevronDown
                                                                className={cn(
                                                                    "h-4 w-4 transition-transform",
                                                                    showUnassigned && "rotate-180"
                                                                )}
                                                            />
                                                        </button>

                                                        {showUnassigned && (
                                                            <div className="p-5 space-y-5 bg-white">

                                                                {/* TOP ACTION BAR */}
                                                                <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">

                                                                    <div className="w-full md:max-w-[260px]">
                                                                        <Select
                                                                            value={selectedMember}
                                                                            onValueChange={setSelectedMember}
                                                                        >
                                                                            <SelectTrigger className="h-10">
                                                                                <SelectValue placeholder="Assign member" />
                                                                            </SelectTrigger>

                                                                            <SelectContent>
                                                                                {members.map((member) => (
                                                                                    <SelectItem
                                                                                        key={member.id}
                                                                                        value={String(member.id)}
                                                                                    >
                                                                                        {member.user_name}
                                                                                    </SelectItem>
                                                                                ))}
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>

                                                                    <Button
                                                                        type="button"
                                                                        disabled={
                                                                            !selectedMember ||
                                                                            selectedDefects.length === 0 ||
                                                                            isSaving
                                                                        }
                                                                        onClick={async () => {
                                                                            try {
                                                                                setIsSaving(true);

                                                                                await createTask(workOrderId, {
                                                                                    assigned_to: selectedMember,
                                                                                    defect_ids: selectedDefects,
                                                                                });

                                                                                toast.success("Tasks assigned");

                                                                                setSelectedDefects([]);
                                                                                setSelectedMember("");

                                                                                await queryClient.invalidateQueries({
                                                                                    queryKey: ["work-order-tasks", workOrderId],
                                                                                });
                                                                            } catch (error: any) {
                                                                                toast.error(
                                                                                    error?.message || "Failed to assign"
                                                                                );
                                                                            } finally {
                                                                                setIsSaving(false);
                                                                            }
                                                                        }}
                                                                    >
                                                                        Assign Selected
                                                                    </Button>
                                                                </div>

                                                                {/* TABLE HEADER */}
                                                                <div className="hidden lg:grid grid-cols-12 gap-4 px-4 text-[10px] font-black uppercase tracking-widest text-gray-500">
                                                                    <div className="col-span-1"></div>
                                                                    <div className="col-span-2">Defect ID</div>
                                                                    <div className="col-span-3">Defect Detail</div>
                                                                    <div className="col-span-4">Task</div>
                                                                </div>

                                                                {/* TASK LIST */}
                                                                <div className="space-y-3">
                                                                    {unassignedDefects.map((defect, idx) => {
                                                                        const defectKey = String(defect.id);

                                                                        const defectId = String(
                                                                            (defect as any)?.source_defect_id ||
                                                                            (defect as any)?.defect_id ||
                                                                            ""
                                                                        ).trim();

                                                                        return (
                                                                            <div
                                                                                key={defect.id}
                                                                                className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-xl border p-4 hover:bg-gray-50 transition"
                                                                            >

                                                                                {/* CHECKBOX */}
                                                                                <div className="lg:col-span-1 flex items-center">
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        checked={selectedDefects.includes(defectKey)}
                                                                                        onChange={(e) => {
                                                                                            if (e.target.checked) {
                                                                                                setSelectedDefects((prev) => [
                                                                                                    ...prev,
                                                                                                    defectKey,
                                                                                                ]);
                                                                                            } else {
                                                                                                setSelectedDefects((prev) =>
                                                                                                    prev.filter((id) => id !== defectKey)
                                                                                                );
                                                                                            }
                                                                                        }}
                                                                                        className="h-4 w-4 mt-1"
                                                                                    />
                                                                                </div>

                                                                                {/* DEFECT ID */}
                                                                                <div className="lg:col-span-2">
                                                                                    <p className="text-xs font-mono text-gray-700">
                                                                                        {defectId || "—"}
                                                                                    </p>
                                                                                </div>

                                                                                {/* DETAIL */}
                                                                                <div className="lg:col-span-3 flex items-start gap-3">
                                                                                    <Badge
                                                                                        variant="outline"
                                                                                        className={cn(
                                                                                            "text-[10px] uppercase",
                                                                                            SEVERITY_STYLES[defect.severity]
                                                                                        )}
                                                                                    >
                                                                                        {defect.severity}
                                                                                    </Badge>
                                                                                    <p className="text-sm text-gray-700">
                                                                                        {defectLabel(defect, idx)}
                                                                                    </p>
                                                                                </div>

                                                                                {/* TASK */}
                                                                                <div className="lg:col-span-4">
                                                                                    <p className="text-sm font-semibold text-gray-900">
                                                                                        {taskForDefect(defect, taskByDefectId)}
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {/* ===================================================== */}
                                                {/* ASSIGNED TASKS */}
                                                {/* ===================================================== */}
                                                {assignedDefects.length > 0 && (
                                                    <div className="rounded-2xl border overflow-hidden">
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowAssigned((p) => !p)}
                                                            className="w-full flex items-center justify-between bg-gray-50 px-5 py-4 border-b"
                                                        >
                                                            <div>
                                                                <h3 className="text-sm font-bold text-gray-900">
                                                                    Assigned Tasks
                                                                </h3>

                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    {assignedDefects.length} assigned
                                                                </p>
                                                            </div>

                                                            <ChevronDown
                                                                className={cn(
                                                                    "h-4 w-4 transition-transform",
                                                                    showAssigned && "rotate-180"
                                                                )}
                                                            />
                                                        </button>

                                                        {showAssigned && (
                                                            <div className="p-5 space-y-3 bg-white">

                                                                {/* HEADER */}
                                                                <div className="hidden lg:grid grid-cols-12 gap-4 px-4 text-[10px] font-black uppercase tracking-widest text-gray-500">
                                                                    <div className="col-span-2">Defect ID</div>
                                                                    <div className="col-span-3">Defect Detail</div>
                                                                    <div className="col-span-4">Task</div>
                                                                    <div className="col-span-2">Assigned To</div>
                                                                </div>

                                                                {assignedDefects.map((defect, idx) => {
                                                                    const defectKey = String(defect.id);

                                                                    const assignedTask =
                                                                        taskMapByDefectId[defectKey];

                                                                    const defectId = String(
                                                                        (defect as any)?.source_defect_id ||
                                                                        (defect as any)?.defect_id ||
                                                                        ""
                                                                    ).trim();

                                                                    return (
                                                                        <div
                                                                            key={defect.id}
                                                                            className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-xl border bg-gray-50 p-4"
                                                                        >

                                                                            {/* DEFECT ID */}
                                                                            <div className="lg:col-span-2">
                                                                                <p className="text-xs font-mono text-gray-700">
                                                                                    {defectId || "—"}
                                                                                </p>
                                                                            </div>

                                                                            {/* DETAIL */}
                                                                            <div className="lg:col-span-3 flex items-start gap-3">
                                                                                <Badge
                                                                                    variant="outline"
                                                                                    className={cn(
                                                                                        "text-[10px] uppercase",
                                                                                        SEVERITY_STYLES[defect.severity]
                                                                                    )}
                                                                                >
                                                                                    {defect.severity}
                                                                                </Badge>
                                                                                <p className="text-sm text-gray-700">
                                                                                    {defectLabel(defect, idx)}
                                                                                </p>
                                                                            </div>

                                                                            {/* TASK */}
                                                                            <div className="lg:col-span-4">
                                                                                <p className="text-sm font-semibold text-gray-900">
                                                                                    {taskForDefect(defect, taskByDefectId)}
                                                                                </p>
                                                                            </div>

                                                                            {/* ASSIGNED MEMBER */}
                                                                            <div className="lg:col-span-2">
                                                                                <Badge className="bg-blue-100 text-blue-700 border-0">
                                                                                    {assignedTask?.assigned_to_member_name}
                                                                                </Badge>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
