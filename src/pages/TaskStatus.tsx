import { useEffect, useState } from "react";
import {
    Bold,
    Italic,
    Underline,
    List,
    Pencil,
    Trash2,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { getTaskDetail, updateTask } from "@/services/tasks";

export default function TaskStatusPage() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [status, setStatus] = useState("pending");
    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(false);

    const [taskDetails, setTaskDetails] = useState<any>(null);

    useEffect(() => {
        if (!id) return;

        const fetchTaskDetail = async () => {
            try {
                setLoading(true);

                const response = await getTaskDetail(id);

                // if API returns { data: {...} }
                const data = response?.data || response;

                setTaskDetails(data);

                // prefill status
                setStatus(data?.status || "pending");
            } catch (error) {
                console.error("Failed to fetch task detail", error);
            } finally {
                setLoading(false);
            }
        };

        fetchTaskDetail();
    }, [id]);

    const handleSubmit = async () => {
        try {
            if (!id) return;

            const payload = {
                status,
                comment,
            };

            await updateTask(id, payload);

            alert("Task updated successfully");

            navigate(-1);
        } catch (error) {
            console.error(error);
            alert("Failed to update task");
        }
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="p-6">Loading task details...</div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4">

                {/* Left Section */}
                <div className="lg:col-span-8 space-y-6">

                    {/* Task Card */}
                    <Card className="rounded-2xl border shadow-sm">
                        <CardContent className="p-0">

                            {/* Header */}
                            <div className="flex items-center gap-4 p-6 border-b">
                                <div className="h-12 w-12 rounded-full bg-slate-300" />

                                <div>
                                    <p className="font-medium text-[#3c4b78]">
                                        {taskDetails?.assigned_to_member_name || "—"}
                                    </p>

                                    <p className="text-sm text-muted-foreground">
                                        {taskDetails?.created_at
                                            ? new Date(taskDetails.created_at).toLocaleString()
                                            : "—"}
                                    </p>
                                </div>
                            </div>

                            {/* Body */}
                            <div className="p-6">
                                {/* Show Task Number as Title */}
                                <h2 className="text-3xl font-semibold text-[#1f3566]">
                                    {taskDetails?.task_number || "Task"}
                                </h2>

                                {/* Show Defect ID / Task Info */}
                                <p className="mt-6 text-[#5d6b8a]">
                                    Defect ID: {taskDetails?.defect || "—"}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Update Section */}
                    <Card className="rounded-2xl border shadow-sm">
                        <CardContent className="p-6 space-y-6">

                            {/* Activity */}
                            <div className="flex items-start gap-4">
                                <div className="h-12 w-12 rounded-full bg-slate-300" />

                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-[#3c4b78]">
                                            {taskDetails?.assigned_to_member_name || "—"}
                                        </span>

                                        <span className="text-sm text-muted-foreground">
                                            {taskDetails?.updated_at
                                                ? new Date(taskDetails.updated_at).toLocaleString()
                                                : "—"}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-[#5d6b8a]">
                                        Current status:{" "}
                                        {taskDetails?.status?.replace(/_/g, " ")}
                                    </p>
                                </div>
                            </div>

                            {/* Comment */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Comment *
                                </label>

                                <div className="rounded-md border overflow-hidden">

                                    {/* Toolbar */}
                                    <div className="border-b flex items-center gap-2 px-3 py-2 bg-white">
                                        <Button variant="ghost" size="icon">
                                            <Bold className="h-4 w-4" />
                                        </Button>

                                        <Button variant="ghost" size="icon">
                                            <Italic className="h-4 w-4" />
                                        </Button>

                                        <Button variant="ghost" size="icon">
                                            <Underline className="h-4 w-4" />
                                        </Button>

                                        <Button variant="ghost" size="icon">
                                            <List className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    <Textarea
                                        value={comment}
                                        onChange={(e) =>
                                            setComment(e.target.value)
                                        }
                                        className="min-h-[180px] border-0 focus-visible:ring-0"
                                        placeholder="Write your comment..."
                                    />
                                </div>
                            </div>

                            {/* Status */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Status *
                                </label>

                                <Select
                                    value={status}
                                    onValueChange={setStatus}
                                >
                                    <SelectTrigger className="h-11">
                                        <SelectValue />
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
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Buttons */}
                            <div className="flex items-center justify-end gap-3">
                                <Button
                                    variant="secondary"
                                    className="min-w-[90px]"
                                    onClick={() => navigate(-1)}
                                >
                                    BACK
                                </Button>

                                <Button
                                    onClick={handleSubmit}
                                    variant="default"
                                    className=" hover:bg-red-600 text-white min-w-[100px]"
                                >
                                    SUBMIT
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Section */}
                <div className="lg:col-span-4">
                    <Card className="rounded-2xl border shadow-sm">
                        <CardContent className="p-6">

                            <h3 className="text-2xl font-semibold mb-6">
                                Details
                            </h3>

                            <div className="space-y-6">

                                <DetailRow
                                    label="Work Order"
                                    value={taskDetails?.work_order_number || "—"}
                                />

                                <DetailRow
                                    label="Assigned To"
                                    value={taskDetails?.assigned_to_member_name || "—"}
                                />

                                <DetailRow
                                    label="Status"
                                    value={
                                        taskDetails?.status?.replace(/_/g, " ") || "—"
                                    }
                                />

                                <DetailRow
                                    label="Priority"
                                    value={taskDetails?.priority || "—"}
                                />

                                <DetailRow
                                    label="Start Date"
                                    value={taskDetails?.start_date || "—"}
                                />

                                <DetailRow
                                    label="End Date"
                                    value={taskDetails?.end_date || "—"}
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

function DetailRow({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div className="flex items-center justify-between border-b pb-4 last:border-0">
            <span className="text-[#65708b]">
                {label}
            </span>

            <span className="bg-[#eef1f7] text-[#5f7397] text-xs font-semibold px-3 py-1 rounded-md uppercase">
                {value}
            </span>
        </div>
    );
}