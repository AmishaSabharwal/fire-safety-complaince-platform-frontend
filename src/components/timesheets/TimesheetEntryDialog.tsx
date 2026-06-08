/**
 * TimesheetEntryDialog — Log Time dialog with 2-step Project → Task cascade.
 *
 * Flow:
 * 1. User picks a Date (today by default)
 * 2. User enters Time Spent in JIRA format ("1h 30m", "45m", "2h")
 * 3. User picks Activity Type
 * 4. When Activity Type is "work_order":
 *    a. User selects Project (Work Order) from their team's list
 *    b. Task dropdown filters to that WO's plan tasks
 *    c. Description auto-fills from the selected task text
 *    d. User sets their own Estimated Finish Date for that task
 * 5. Save
 */
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createTimesheet, updateTimesheet, listTimesheets } from "@/services/timesheets";
import { listWorkOrders, listWorkOrderPlanTasks } from "@/services/workOrders";
import { listBuildingSurveys } from "@/services/surveys";
import { listQuotations } from "@/services/quotations";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Constants — map pattern
// ---------------------------------------------------------------------------

const ACTIVITY_TYPES = [
  { value: "work_order", label: "Task (Work Order)" },
  { value: "survey", label: "Survey" },
  { value: "quotation", label: "Quotation" },
  { value: "qa_review", label: "QA Review" },
  { value: "site_work", label: "Site Work" },
  { value: "admin", label: "Admin" },
  { value: "other", label: "Other" },
];

const SEVERITY_VARIANT: Record<string, string> = {
  critical: "destructive",
  major: "secondary",
  minor: "outline",
};

// ---------------------------------------------------------------------------
// Time string parser (JIRA format: "2h 30m", "45m", "1h", "1.5h")
// ---------------------------------------------------------------------------

function parseTimeString(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;

  const patterns: [RegExp, number][] = [
    [/(\d+(?:\.\d+)?)w/, 40],
    [/(\d+(?:\.\d+)?)d/, 8],
    [/(\d+(?:\.\d+)?)h/, 1],
    [/(\d+(?:\.\d+)?)m/, 1 / 60],
  ];

  const total = patterns.reduce((acc, [regex, mult]) => {
    const match = cleaned.match(regex);
    return match ? acc + parseFloat(match[1]) * mult : acc;
  }, 0);

  // Fallback: plain decimal number treated as hours
  if (total === 0) {
    const plain = parseFloat(cleaned);
    return isNaN(plain) ? null : plain;
  }

  return total > 0 ? total : null;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface TimesheetEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: Date;
  editEntry?: {
    id: string;
    date: string;
    hours: number;
    activity_type: string;
    reference_id: string | null;
    description: string | null;
    plan_task?: string | null;
    estimated_finish_date?: string | null;
    work_order_id?: string | null;
  } | null;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const TimesheetEntryDialog = ({
  open,
  onOpenChange,
  defaultDate,
  editEntry,
}: TimesheetEntryDialogProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // ── Core fields ──────────────────────────────────────────────────────────
  const [date, setDate] = useState<Date>(defaultDate || new Date());
  const [timeSpent, setTimeSpent] = useState("2h");
  const [activityType] = useState("work_order"); // Defaulted internally to task/work_order
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  // ── Job → Task cascade ───────────────────────────────────────────────────
  const [selectedWoId, setSelectedWoId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [estimatedFinish, setEstimatedFinish] = useState("");

  // ── Data fetching ─────────────────────────────────────────────────────────
  const { data: workOrders = [], isLoading: loadingWOs } = useQuery({
    queryKey: ["work-orders-dropdown"],
    queryFn: () => listWorkOrders({ page_size: 500 }),
    enabled: open && activityType === "work_order",
  });

  const { data: planTasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ["wo-plan-tasks", selectedWoId],
    queryFn: () => listWorkOrderPlanTasks(selectedWoId),
    enabled: open && !!selectedWoId,
  });

  // Filter work orders to match the exact definition of a "Job"
  const jobs = useMemo(() => {
    return (workOrders || []).filter(
      (wo: any) =>
        Number(wo?.defect_count || 0) > 0 &&
        Boolean(wo?.team || wo?.assigned_to || wo?.job_number)
    );
  }, [workOrders]);

  // ── Reset form when dialog opens / edit entry changes ────────────────────
  useEffect(() => {
    if (editEntry) {
      setDate(new Date(editEntry.date));
      setTimeSpent(String(editEntry.hours) + "h");
      setDescription(editEntry.description || "");
      setSelectedWoId(editEntry.work_order_id || "");
      setSelectedTaskId(editEntry.plan_task || "");
      setEstimatedFinish(editEntry.estimated_finish_date || "");
    } else {
      setDate(defaultDate || new Date());
      setTimeSpent("2h");
      setDescription("");
      setSelectedWoId("");
      setSelectedTaskId("");
      setEstimatedFinish("");
    }
  }, [editEntry, defaultDate, open]);

  // ── Auto-fill description when task is selected ───────────────────────────
  useEffect(() => {
    if (!selectedTaskId) return;
    const task = planTasks.find((t) => t.id === selectedTaskId);
    if (task) setDescription(task.task);
  }, [selectedTaskId, planTasks]);

  // ── Save handler ──────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!user) return;

    const hours = parseTimeString(timeSpent);
    if (!hours || hours <= 0) {
      toast.error('Enter a valid time (e.g. "2h", "3h 30m", "8h")');
      return;
    }
    if (hours < 2 || hours > 8) {
      toast.error("Time logged must be between 2h and 8h.");
      return;
    }

    // Job selection is required
    if (!selectedWoId) {
      toast.error("Please select a Job.");
      return;
    }

    // Task selection is required
    if (!selectedTaskId) {
      toast.error("Please select a Task.");
      return;
    }

    // Daily hours guard
    try {
      const dateStr = format(date, "yyyy-MM-dd");
      const existing = await listTimesheets({ user: user.id, date_from: dateStr, date_to: dateStr });
      const existingHours = (existing || [])
        .filter((e: any) => !editEntry || e.id !== editEntry.id)
        .reduce((sum: number, e: any) => sum + Number(e.hours), 0);
      if (existingHours + hours > 8) {
        toast.error(`Cannot exceed 8h/day. Already ${existingHours}h logged.`);
        return;
      }
    } catch (e) {
      console.error("Daily check failed", e);
    }

    setSaving(true);
    try {
      const payload: Record<string, any> = {
        date: format(date, "yyyy-MM-dd"),
        hours,
        activity_type: activityType,
        description: description || null,
        status: "in_progress",
        // Task cascade fields
        plan_task: selectedTaskId || null,
        estimated_finish_date: estimatedFinish || null,
      };

      if (editEntry) {
        await updateTimesheet(editEntry.id, payload);
        toast.success("Entry updated");
      } else {
        await createTimesheet(payload);
        toast.success("Time logged ✓");
      }

      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    }
    setSaving(false);
  };

  // ── Selected task for badge display ──────────────────────────────────────
  const selectedTask = planTasks.find((t) => t.id === selectedTaskId);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{editEntry ? "Edit Time Entry" : "Log Time"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Date */}
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, "EEE, dd MMM yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} />
              </PopoverContent>
            </Popover>
          </div>

          {/* Time Spent — JIRA format */}
          <div className="space-y-1.5">
            <Label htmlFor="time-spent">
              Time Spent <span className="text-destructive">*</span>
            </Label>
            <Input
              id="time-spent"
              placeholder='e.g. "2h"  "3h 30m"  "8h"'
              value={timeSpent}
              onChange={(e) => setTimeSpent(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Format: w = weeks · d = days (8h) · h = hours · m = minutes
            </p>
          </div>

          {/* ── Job / Task cascade ── */}
          <>
            {/* STEP 1 — Job Selection */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">1</span>
                Job
                <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedWoId}
                onValueChange={(v) => {
                  setSelectedWoId(v);
                  setSelectedTaskId("");
                  setDescription("");
                }}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={loadingWOs ? "Loading jobs…" : "Select Job"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {jobs.map((wo) => (
                    <SelectItem key={wo.id} value={wo.id}>
                      <span className="font-mono text-xs mr-2 text-muted-foreground">
                        {wo.job_number || wo.work_order_number}
                      </span>
                      {wo.description?.slice(0, 45) || wo.building_name || wo.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* STEP 2 — Task (filtered to selected Job) */}
            {selectedWoId && (
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">2</span>
                  Task
                  <span className="text-destructive">*</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground font-normal">
                    {loadingTasks ? "Loading…" : `${planTasks.length} tasks`}
                  </span>
                </Label>
                {loadingTasks ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading tasks…
                  </div>
                ) : planTasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-1">
                    No AI plan tasks generated for this job yet.
                  </p>
                ) : (
                  <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select task" />
                    </SelectTrigger>
                    <SelectContent>
                      {planTasks.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          <div className="flex items-center gap-1.5">
                            {t.component && (
                              <span className="text-[10px] font-mono border rounded px-1">
                                {t.component}
                              </span>
                            )}
                            <span className="truncate max-w-[280px]">{t.task}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Selected task context chip */}
                {selectedTask && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    {selectedTask.component && (
                      <Badge variant="outline" className="text-[10px]">
                        {selectedTask.component}
                      </Badge>
                    )}
                    {selectedTask.severity && (
                      <Badge
                        variant={(SEVERITY_VARIANT[selectedTask.severity.toLowerCase()] as any) ?? "outline"}
                        className="text-[10px] capitalize"
                      >
                        {selectedTask.severity}
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 — Estimated Finish Date */}
            {selectedWoId && (
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">3</span>
                  Estimated Finish Date
                  <span className="text-xs text-muted-foreground font-normal ml-1">
                    — when do you think you'll finish this task?
                  </span>
                </Label>
                <Input
                  type="date"
                  value={estimatedFinish}
                  onChange={(e) => setEstimatedFinish(e.target.value)}
                  min={format(new Date(), "yyyy-MM-dd")}
                />
              </div>
            )}
          </>

          {/* Description (auto-filled from task, user can edit) */}
          <div className="space-y-1.5">
            <Label htmlFor="description">
              Description
              {selectedTaskId && (
                <span className="text-xs text-muted-foreground ml-1.5 font-normal">
                  (auto-filled from task)
                </span>
              )}
            </Label>
            <Textarea
              id="description"
              placeholder="What did you work on?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </span>
            ) : editEntry ? (
              "Update"
            ) : (
              "Save Log"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
