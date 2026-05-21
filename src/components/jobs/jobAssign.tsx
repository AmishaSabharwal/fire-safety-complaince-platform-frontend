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
import { createTask, getTaskDetail, updateTaskStatus } from "@/services/tasks";
import { useNavigate } from "react-router-dom";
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
    taskByDefectId: Record<string, WorkOrderAiPlanTask>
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
    user_name: string;
    user_email: string;
    role: string;
};

type Props = {
    workOrderId: string;
    defects: WorkOrderDefect[];
    members: Members[]
};

export function JobAssign({ workOrderId, defects, members }: Props) {
    const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);
    const navigate = useNavigate();

    const [isSaving, setIsSaving] = useState(false);

    const [priority, setPriority] = useState("medium");

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [taskStatus, setTaskStatus] = useState<
        Record<string, string>
    >({});

    const [taskComments, setTaskComments] = useState<
        Record<string, string>
    >({});

    const [updatingTaskId, setUpdatingTaskId] =
        useState<string | null>(null);

    // task assignment state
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
        [defectsByAssetId]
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
                })
            );

            return results.reduce<Record<string, AssetDetail>>(
                (acc, [id, asset]) => {
                    if (asset) acc[id] = asset;
                    return acc;
                },
                {}
            );
        },
        enabled: assetIds.length > 0,
        staleTime: 5 * 60 * 1000,
        retry: 1,
    });

    if (!defects.length)
        return (
            <div className="p-6 text-sm text-gray-500">
                No defects found.
            </div>
        );

    const handleAssign = async () => {
        try {
            setIsSaving(true);

            const groupedAssignments: Record<string, string[]> = {};

            Object.entries(assignedMembers).forEach(
                ([defectId, memberId]) => {
                    if (!memberId) return;

                    if (!groupedAssignments[memberId]) {
                        groupedAssignments[memberId] = [];
                    }

                    groupedAssignments[memberId].push(defectId);
                }
            );

            const assignmentEntries = Object.entries(groupedAssignments);

            if (!assignmentEntries.length) {
                toast.error("Please assign at least one task");
                return;
            }

            for (const [memberId, defectIds] of assignmentEntries) {
                const payload = {
                    assigned_to: memberId,
                    defect_ids: defectIds,
                    start_date: startDate || null,
                    end_date: endDate || null,
                };

                await createTask(workOrderId, payload);
            }

            toast.success("Tasks assigned successfully");
        } catch (error: any) {
            console.error(error);
            toast.error(error?.message || "Failed to assign tasks");
        } finally {
            setIsSaving(false);
        }
    };

    const isDefectAssigned = (defect: any) => {
        return Boolean(
            defect?.assigned_to ||
            defect?.task_assigned ||
            defect?.task_id
        );
    };

    const assignedTaskIds = useMemo(() => {
    return defects
        .map((d: any) =>
            String(
                d?.task_id ||
                d?.task?.id ||
                ""
            ).trim()
        )
        .filter(Boolean);
}, [defects]);

const { data: taskDetailsById = {} } = useQuery({
    queryKey: [
        "task-details",
        assignedTaskIds.join(","),
    ],
    enabled: assignedTaskIds.length > 0,
    queryFn: async () => {
        const results = await Promise.all(
            assignedTaskIds.map(async (id) => {
                try {
                    const task =
                        await getTaskDetail(id);

                    return [id, task] as const;
                } catch {
                    return [id, null] as const;
                }
            })
        );

        return results.reduce<
            Record<string, any>
        >((acc, [id, task]) => {
            if (task) {
                acc[id] = task;
            }

            return acc;
        }, {});
    },
});

    const handleStatusUpdate = async (
        defect: any
    ) => {
        try {
            const taskNumber =
                defect?.task_number ||
                defect?.task?.task_number;

            if (!taskNumber) {
                toast.error("Task number missing");
                return;
            }

            setUpdatingTaskId(String(defect.id));

            await updateTaskStatus(taskNumber, {
                status:
                    taskStatus[String(defect.id)] ||
                    "in_progress",

                comment:
                    taskComments[String(defect.id)] ||
                    "",
            });

            toast.success("Task updated");
        } catch (error: any) {
            console.error(error);
            toast.error(
                error?.message ||
                "Failed to update task"
            );
        } finally {
            setUpdatingTaskId(null);
        }
    };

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

                const imageUrl =
                    stableDefectImageUrl || fallbackAssetDefectImageUrl;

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
                                            setExpandedAssetId(
                                                isExpanded ? null : assetId
                                            )
                                        }
                                        className={[
                                            "h-9 w-9 rounded-full transition-all duration-300",
                                            isExpanded
                                                ? "bg-gray-900 text-white hover:bg-gray-900"
                                                : "bg-gray-50 text-gray-400 hover:bg-gray-100",
                                        ].join(" ")}
                                        aria-label={
                                            isExpanded
                                                ? "Collapse asset"
                                                : "Expand asset"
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
                                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                        {/* Image */}
                                        <div className="space-y-3 lg:col-span-2">
                                            <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                                <ImageIcon className="h-3.5 w-3.5 opacity-50" />
                                                Defect Image
                                            </div>

                                            <div className="aspect-[1.5/1] bg-gray-50 rounded-xl overflow-hidden border border-gray-200 shadow-inner w-full max-w-[140px]">
                                                {imageUrl ? (
                                                    <img
                                                        src={imageUrl}
                                                        alt="Defect"
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                        referrerPolicy="no-referrer"
                                                        onError={(e) => {
                                                            const img =
                                                                e.currentTarget as HTMLImageElement;

                                                            const fallback = (asset as any)
                                                                ?.defect_image_url as
                                                                | string
                                                                | undefined;

                                                            if (
                                                                fallback &&
                                                                img.src !== fallback
                                                            ) {
                                                                img.src = fallback;
                                                            }
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                                                        <Camera className="h-4 w-4 mr-1" />
                                                        No image
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Defect IDs */}
                                        <div className="space-y-3 lg:col-span-2">
                                            <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                                <Hash className="h-3.5 w-3.5 opacity-50" />
                                                Defect ID
                                            </div>

                                            <div className="space-y-2">
                                                {defectsForAsset.map((d) => {
                                                    const defectId = String(
                                                        (d as any)?.source_defect_id ||
                                                        (d as any)?.defect_id ||
                                                        ""
                                                    ).trim();

                                                    return (
                                                        <div
                                                            key={`${d.id}-defect-id`}
                                                            className="text-xs font-mono text-gray-700 break-all"
                                                        >
                                                            {defectId || "—"}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Defect Details */}
                                        <div className="space-y-3 lg:col-span-3">
                                            <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                                <Info className="h-3.5 w-3.5 opacity-50" />
                                                Defect Detail
                                            </div>

                                            <div className="space-y-2">
                                                {defectsForAsset.map((d, idx) => (
                                                    <div
                                                        key={d.id}
                                                        className="flex items-start gap-2"
                                                    >
                                                        <Badge
                                                            variant="outline"
                                                            className={cn(
                                                                "mt-0.5 shrink-0 text-[10px] font-black uppercase tracking-widest border",
                                                                SEVERITY_STYLES[d.severity] ||
                                                                "bg-gray-50 text-gray-700 border-gray-200"
                                                            )}
                                                        >
                                                            {String(d.severity || "minor")}
                                                        </Badge>

                                                        <p className="min-w-0 text-[13px] text-gray-700 leading-relaxed font-medium">
                                                            {defectLabel(d, idx)}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Tasks + Member Assignment */}
                                        <div className="space-y-3 lg:col-span-5">
                                            <div className="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest">
                                                <ClipboardList className="h-3.5 w-3.5" />
                                                Tasks
                                            </div>

                                            <div className="space-y-4">
                                                {defectsForAsset.map((defect) => (
                                                    <div
                                                        key={`${assetId}-task-${defect.id}`}
                                                        className="flex items-start gap-4 rounded-xl p-3"
                                                    >
                                                        <div className="flex gap-2 flex-1">
                                                            <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-gray-900 flex-shrink-0" />

                                                            <span className="text-[13px] text-gray-900 leading-relaxed font-semibold">
                                                                {taskForDefect(
                                                                    defect,
                                                                    taskByDefectId
                                                                )}
                                                            </span>
                                                        </div>

                                                        {/* Member Assignment */}
                                                        <div className="w-[180px] shrink-0">
                                                            {isDefectAssigned(defect) ? (
                                                                <div className="space-y-3 w-[220px]">
                                                                    <div className="h-9 px-3 rounded-md border border-emerald-200 bg-emerald-50 flex items-center text-xs font-semibold text-emerald-700">
                                                                        {defect?.assigned_to_name ||
                                                                            defect?.assigned_user_name ||
                                                                            "Assigned"}
                                                                    </div>

                                                                    <Select
                                                                        value={
                                                                            taskStatus[String(defect.id)] ||
                                                                            ""
                                                                        }
                                                                        onValueChange={(value) =>
                                                                            setTaskStatus((prev) => ({
                                                                                ...prev,
                                                                                [String(defect.id)]: value,
                                                                            }))
                                                                        }
                                                                    >
                                                                        <SelectTrigger className="h-9 text-xs">
                                                                            <SelectValue placeholder="Update status" />
                                                                        </SelectTrigger>

                                                                        <SelectContent>
                                                                            <SelectItem value="pending">
                                                                                Pending
                                                                            </SelectItem>

                                                                            <SelectItem value="in_progress">
                                                                                In Progress
                                                                            </SelectItem>

                                                                            <SelectItem value="completed">
                                                                                Completed
                                                                            </SelectItem>

                                                                            <SelectItem value="blocked">
                                                                                Blocked
                                                                            </SelectItem>
                                                                        </SelectContent>
                                                                    </Select>

                                                                    <Input
                                                                        placeholder="Add comment"
                                                                        value={
                                                                            taskComments[String(defect.id)] ||
                                                                            ""
                                                                        }
                                                                        onChange={(e) =>
                                                                            setTaskComments((prev) => ({
                                                                                ...prev,
                                                                                [String(defect.id)]:
                                                                                    e.target.value,
                                                                            }))
                                                                        }
                                                                        className="h-9 text-xs"
                                                                    />

                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        className="w-full"
                                                                        disabled={
                                                                            updatingTaskId ===
                                                                            String(defect.id)
                                                                        }
                                                                        onClick={() =>
                                                                            handleStatusUpdate(defect)
                                                                        }
                                                                    >
                                                                        {updatingTaskId ===
                                                                            String(defect.id)
                                                                            ? "Updating..."
                                                                            : "Update Status"}
                                                                    </Button>
                                                                </div>
                                                            ) : (
                                                                <Select
                                                                    value={
                                                                        assignedMembers[
                                                                        String(defect.id)
                                                                        ] || ""
                                                                    }
                                                                    onValueChange={(value) =>
                                                                        setAssignedMembers((prev) => ({
                                                                            ...prev,
                                                                            [String(defect.id)]: value,
                                                                        }))
                                                                    }
                                                                >
                                                                    <SelectTrigger className="h-9 text-xs">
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
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end pt-4">
                                        <Button
                                            type="button"
                                            onClick={handleAssign}
                                            disabled={isSaving}
                                            className="min-w-[140px]"
                                        >
                                            {isSaving ? "Assigning..." : "Assign Tasks"}
                                        </Button>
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