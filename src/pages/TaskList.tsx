import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Briefcase, Plus, Ear, EarOff, Pen, PencilRuler, PencilLine, Play, Pause, Eye } from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

import { listTasks, Tasks } from "@/services/tasks";

export default function TaskList() {
    const navigate = useNavigate();

    const [searchQuery, setSearchQuery] = useState("");
    const [tasks, setTasks] = useState<Tasks[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        fetchTasks();
    }, []);

    const fetchTasks = async () => {
        try {
            setIsLoading(true);

            const response = await listTasks();

            setTasks(response?.results);
        } catch (error) {
            console.error("Failed to fetch tasks", error);
        } finally {
            setIsLoading(false);
        }
    };

    console.log(tasks)

    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const query = searchQuery.toLowerCase();

            return (
                task.task_number?.toLowerCase().includes(query) ||
                task.work_order_number?.toLowerCase().includes(query) ||
                task.assigned_to_member_name?.toLowerCase().includes(query) ||
                task.priority?.toLowerCase().includes(query) ||
                task.status?.toLowerCase().includes(query)
            );
        });
    }, [tasks, searchQuery]);

    const getPrimarySurveyAction = (task: Tasks) => {
        if (task.status === "pending") {
            return {
                label: "Execute",
                icon: Play,
                title: "Start Task",
                onClickPath: `/work-orders/tasks/${task.task_number}/status`,
            };
        }

        if (task.status === "in_progress") {
            return {
                label: "Execute",
                icon: Pause,
                title: "Complete Task",
                onClickPath: `/work-orders/tasks/${task.task_number}/status`,
            };
        }

        if (task.status === "completed") {
            return {
                label: "View",
                icon: Eye,
                title: "View Task Detail",
                onClickPath: `/work-orders/tasks/${task.task_number}/status`,
            };
        };
    }

    return (
        <AppLayout>
            <div className="space-y-6">

                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Tasks
                        </h1>

                        <p className="text-muted-foreground">
                            Manage tasks for work orders
                        </p>
                    </div>

                    <Button
                        onClick={() =>
                            navigate("/work-orders/tasks/new")
                        }
                        className="w-full sm:w-auto"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Tasks
                    </Button>
                </div>

                {/* Search */}
                <div className="relative w-full sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        placeholder="Search by task, work order, member..."
                        value={searchQuery}
                        onChange={(e) =>
                            setSearchQuery(e.target.value)
                        }
                        className="w-full pl-9"
                    />
                </div>

                {/* Table */}
                <Card>
                    <CardHeader className="pb-3">
                        <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-muted-foreground" />

                            <div className="font-medium">
                                All Tasks ({filteredTasks.length})
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent>
                        {isLoading ? (
                            <div className="flex items-center justify-center py-10 text-muted-foreground">
                                Loading tasks...
                            </div>
                        ) : filteredTasks.length === 0 ? (
                            <div className="flex items-center justify-center py-12 text-muted-foreground">
                                No tasks found
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Task ID</TableHead>
                                        <TableHead>Work Order ID</TableHead>
                                        <TableHead>Assigned To</TableHead>
                                        <TableHead>Priority</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Assigned Date</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>

                                <TableBody>
                                    {filteredTasks.map((task) => {
                                        const primaryAction = getPrimarySurveyAction(task);
                                        return (
                                            <TableRow
                                                key={task.id}
                                                className="cursor-pointer hover:bg-muted/50"
                                            >
                                                <TableCell className="font-medium">
                                                    {task.task_number}
                                                </TableCell>

                                                <TableCell>
                                                    {task.work_order_number}
                                                </TableCell>

                                                <TableCell>
                                                    {task.assigned_to_member_name || "—"}
                                                </TableCell>

                                                <TableCell className="capitalize">
                                                    {task.priority}
                                                </TableCell>

                                                <TableCell className="capitalize">
                                                    {task.status.replace(/_/g, " ")}
                                                </TableCell>

                                                <TableCell>
                                                    {task.start_date || "—"} - {task.end_date || "—"}
                                                </TableCell>

                                                <TableCell>
                                                    <div className="flex justify-center gap-6">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8"
                                                            onClick={() => navigate(`/work-orders/tasks/${task.task_number}/edit`)}
                                                            title="Edit task"
                                                        >
                                                            <PencilLine className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8"
                                                            onClick={() => navigate(primaryAction.onClickPath)}
                                                            title={primaryAction.title}
                                                        >
                                                            <primaryAction.icon className="h-4 w-4 " />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}