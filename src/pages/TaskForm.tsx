import { useEffect, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { listWorkOrders, WorkOrder } from "@/services/workOrders";
import { createTask, getTaskDetail, getWorkOrder, Member, updateTask, WorkOrderTask } from "@/services/tasks";
import { cn } from "@/lib/utils";
import { useNavigate, useParams } from "react-router-dom";

export default function TaskForm() {
    const { id } = useParams();
    const [isSaving, setIsSaving] = useState(false);
    const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
    const [selectedWorkOrder, setSelectedWorkOrder] = useState("");
    const [assignedTo, setAssignedTo] = useState("");
    const [teamMembers, setTeamMembers] = useState<Member[]>([]);
    const [existingTasks, setExistingTasks] = useState<WorkOrderTask[]>([]);
    const [membersLoading, setMembersLoading] = useState(false);
    const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
    const [priority, setPriority] = useState("high");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        const fetchWorkOrders = async () => {
            try {
                const data = await listWorkOrders();

                setWorkOrders(data);
            } catch (error) {
                console.error("Failed to fetch work orders", error);
            }
        };

        fetchWorkOrders();
    }, []);

    useEffect(() => {
        if (!selectedWorkOrder) {
            setTeamMembers([]);
            setAssignedTo("");
            return;
        }

        const fetchMembers = async () => {
            try {
                setMembersLoading(true);

                const data = await getWorkOrder(
                    selectedWorkOrder
                );

                setTeamMembers(data.members || []);
                setExistingTasks(data.plan_tasks || []);
            } catch (error) {
                console.error("Failed to fetch members", error);
                setTeamMembers([]);
            } finally {
                setMembersLoading(false);
            }
        };

        fetchMembers();
    }, [selectedWorkOrder]);

    const handleSave = async () => {
        try {
            setIsSaving(true);

            const payload = {
                assigned_to: assignedTo,
                defect_ids: selectedTasks,
                start_date: startDate,
                end_date: endDate,
                priority: priority
            };

            if (id) {
                // UPDATE MODE
                await updateTask(id, payload);

                alert("Task updated successfully");
            } else {
                // CREATE MODE
                await createTask(selectedWorkOrder, payload);

                alert("Tasks created successfully");

                setSelectedTasks([]);
                setAssignedTo("");
                setSelectedWorkOrder("");
                setStartDate("");
                setEndDate("");
            }

        } catch (error) {
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    useEffect(() => {
        if (!id) return;

        const fetchTaskDetail = async () => {
            try {
                const data = await getTaskDetail(id);

                // Set form values
                setSelectedWorkOrder(data.work_order);
                setAssignedTo(data.assigned_to);
                setPriority(data.priority);
                setStartDate(data.start_date);
                setEndDate(data.end_date);

                // Preselect defect/task
                if (data.defect) {
                    setSelectedTasks([data.defect]);
                }
            } catch (error) {
                console.error("Failed to fetch task detail", error);
            }
        };

        fetchTaskDetail();
    }, [id]);

    return (
        <AppLayout>
            <div className="flex flex-col flex-1 min-h-0 px-4 pb-4">
                <Card className="h-full flex flex-col rounded-2xl shadow-sm border bg-white">

                    {/* Header */}
                    <CardHeader className="flex flex-row items-center justify-between pb-2 mb-6">
                        <CardTitle className="text-2xl font-semibold text-[#1d3557]">
                            {id ? "Edit Task" : "Add Task"}
                        </CardTitle>
                    </CardHeader>

                    <CardContent className="flex-1 overflow-y-auto space-y-6">

                        {/* Row 1 */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                            {/* Work Order */}
                            <div className="grid gap-2">
                                <Label>
                                    Work Order *
                                </Label>

                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            className="justify-between h-11 font-normal"
                                        >
                                            {selectedWorkOrder
                                                ? workOrders.find(
                                                    (w) => w.id === selectedWorkOrder
                                                )?.work_order_number
                                                : "Select Work Order"}

                                            <ChevronsUpDown className="h-4 w-4 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent
                                        className="w-[--radix-popover-trigger-width] p-0"
                                        align="start"
                                    >
                                        <Command>
                                            <CommandInput placeholder="Search work order..." />

                                            <CommandList>
                                                <CommandEmpty>
                                                    No work order found.
                                                </CommandEmpty>

                                                <CommandGroup>
                                                    {workOrders.map((item) => (
                                                        <CommandItem
                                                            key={item.id}
                                                            value={`${item.work_order_number} ${item.customer_name}`}
                                                            onSelect={() => {
                                                                setSelectedWorkOrder(item.id);
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    selectedWorkOrder === item.id
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />

                                                            <div className="flex flex-col">
                                                                <span className="font-medium">
                                                                    {item.work_order_number}
                                                                </span>

                                                                <span className="text-xs text-muted-foreground">
                                                                    {item.customer_name} •{" "}
                                                                    {item.building_name}
                                                                </span>
                                                            </div>
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Assigned To */}
                            <div className="grid gap-2">
                                <Label>
                                    Assigned To *
                                </Label>

                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            disabled={
                                                !selectedWorkOrder || membersLoading
                                            }
                                            className="justify-between h-11 font-normal"
                                        >
                                            {membersLoading
                                                ? "Loading members..."
                                                : assignedTo
                                                    ? teamMembers.find(
                                                        (m) => m.member_id === assignedTo
                                                    )?.member_name
                                                    : "Select Team Member"}

                                            <ChevronsUpDown className="h-4 w-4 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent
                                        className="w-[--radix-popover-trigger-width] p-0"
                                        align="start"
                                    >
                                        <Command>
                                            <CommandInput placeholder="Search member..." />
                                            <CommandList>
                                                <CommandEmpty>
                                                    No member found.
                                                </CommandEmpty>

                                                <CommandGroup>
                                                    {teamMembers.map((member) => (
                                                        <CommandItem
                                                            key={member.member_id}
                                                            value={member.member_name}
                                                            onSelect={() => {
                                                                setAssignedTo(member.member_id);
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    assignedTo === member.member_id
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />

                                                            {member.member_name}
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>

                        {/* Tasks Checklist */}
                        <div className="grid gap-3">
                            <Label>
                                Tasks *
                            </Label>

                            <div className="border rounded-lg p-4 space-y-3">
                                {existingTasks?.length > 0 ? (
                                    existingTasks?.map((task, index) => (
                                        <label
                                            key={task?.defect_id || index}
                                            className="flex items-start gap-3 cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedTasks.includes(task?.defect_id)}
                                                onChange={(e) => {
                                                    const value = task?.defect_id;

                                                    if (e.target.checked) {
                                                        setSelectedTasks((prev) => [...prev, value]);
                                                    } else {
                                                        setSelectedTasks((prev) =>
                                                            prev.filter((t) => t !== value)
                                                        );
                                                    }
                                                }}
                                                className="mt-1"
                                            />

                                            <span className="text-sm">
                                                {task?.task}
                                            </span>
                                        </label>
                                    ))
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        No tasks available for this work order.
                                    </p>
                                )}
                            </div>
                        </div>
                        {/* Bottom Row */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                            {/* Priority */}
                            <div className="grid gap-2">
                                <Label>
                                    Priority *
                                </Label>

                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            className="justify-between h-11 font-normal"
                                        >
                                            {priority}
                                            <ChevronsUpDown className="h-4 w-4 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                        <Command>
                                            <CommandList>
                                                <CommandGroup>
                                                    <CommandItem onSelect={() => setPriority("high")}>High</CommandItem>
                                                    <CommandItem onSelect={() => setPriority("medium")}>Medium</CommandItem>
                                                    <CommandItem onSelect={() => setPriority("low")}>Low </CommandItem>
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Start Date */}
                            <div className="grid gap-2">
                                <Label>
                                    Start Date *
                                </Label>

                                <Input
                                    type="date"
                                    className="h-11"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    min={new Date().toISOString().split("T")[0]}
                                />
                            </div>

                            {/* End Date */}
                            <div className="grid gap-2">
                                <Label>
                                    End Date *
                                </Label>

                                <Input
                                    type="date"
                                    className="h-11"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    min={startDate || new Date().toISOString().split("T")[0]}
                                />
                            </div>
                        </div>
                    </CardContent>

                    {/* Footer */}
                    <CardFooter className="shrink-0 border-t px-4 md:px-6 py-3 flex items-center justify-end gap-2 bg-background">

                        <Button
                            variant="secondary"
                            onClick={() => navigate(-1)}
                        >
                            CANCEL
                        </Button>

                        <Button
                            onClick={handleSave}
                            disabled={
                                !selectedWorkOrder ||
                                !assignedTo ||
                                selectedTasks.length === 0 ||
                                !startDate ||
                                !endDate ||
                                isSaving
                            }
                            className="bg-black text-white hover:bg-black/90"
                        >
                            {isSaving
                                ? id
                                    ? "UPDATING..."
                                    : "SAVING..."
                                : id
                                    ? "UPDATE"
                                    : "SAVE"}
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </AppLayout>
    );
}