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
import { createTimesheet, updateTimesheet } from "@/services/timesheets";
import { listWorkOrders, listWorkOrderPlanTasks } from "@/services/workOrders";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  existingEntries?: any[];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const TimesheetEntryDialog = ({
  open,
  onOpenChange,
  defaultDate,
  editEntry,
  existingEntries = [],
}: TimesheetEntryDialogProps) => {
  const { user, isSiteTeam } = useAuth();
  const queryClient = useQueryClient();

  // ── Core fields ──────────────────────────────────────────────────────────
  const [date, setDate] = useState<Date>(defaultDate || new Date());
  const [timeSpent, setTimeSpent] = useState("2h");
  const [activityType] = useState("work_order"); // Defaulted internally to task/work_order
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── Job → Task cascade ───────────────────────────────────────────────────
  const [selectedWoId, setSelectedWoId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");

  // ── Data fetching ─────────────────────────────────────────────────────────
  const { data: workOrders = [], isLoading: loadingWOs } = useQuery({
    queryKey: ["work-orders-dropdown"],
    queryFn: () => listWorkOrders({ page_size: 500 }),
    enabled: open && activityType === "work_order",
  });

  const { data: planTasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ["wo-plan-tasks-db", selectedWoId],
    queryFn: () => listWorkOrderPlanTasks(selectedWoId),
    enabled: open && !!selectedWoId,
  });

  // Filter work orders to match the exact definition of a "Job"
  const jobs = useMemo(() => {
    return (workOrders || []).filter(
      (wo: any) =>
        Number(wo?.defect_count || 0) > 0 &&
        Boolean(wo?.team || wo?.assigned_to || wo?.job_number),
    );
  }, [workOrders]);

  // ── Reset form when dialog opens / edit entry changes ────────────────────
  useEffect(() => {
    if (editEntry) {
      setDate(new Date(editEntry.date));
      setTimeSpent(String(editEntry.hours) + "h");
      setDescription(editEntry.description || "");
      setSelectedWoId(editEntry.work_order_id || "");
      setSelectedTaskId(editEntry.plan_task ? String(editEntry.plan_task) : "");
    } else {
      setDate(defaultDate || new Date());
      setTimeSpent("2h");
      setDescription("");
      setSelectedWoId("");
      setSelectedTaskId("");
    }
    setErrors({});
  }, [editEntry, defaultDate, open]);

  // ── Save handler ──────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!user) return;

    const hours = parseTimeString(timeSpent);
    if (!hours || hours <= 0) {
      toast.error('Enter a valid time (e.g. "2h", "3h 30m", "8h")');
      return;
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
      if (e.data && typeof e.data === "object") {
        const nextErrors: Record<string, string> = {};
        Object.entries(e.data).forEach(([key, val]) => {
          const errMsg = Array.isArray(val) ? val[0] : String(val);
          nextErrors[key] = errMsg;
        });
        setErrors(nextErrors);
        // Also show a toast if there are non-field errors or general message
        const nonFieldMsg =
          e.data.non_field_errors?.[0] || e.message || "Failed to save";
        if (e.data.non_field_errors || !Object.keys(nextErrors).length) {
          toast.error(nonFieldMsg);
        }
      } else {
        toast.error(e.message || "Failed to save");
      }
    }
    setSaving(false);
  };

  // ── Selected task for badge display ──────────────────────────────────────
  const selectedTask = planTasks.find((t) => String(t.id) === selectedTaskId);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[760px] max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editEntry ? "Edit Time Entry" : "Log Time"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* Date */}
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, "EEE, dd MMM yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setDate(d)}
                />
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
              onChange={(e) => {
                setTimeSpent(e.target.value);
                setErrors((prev) => ({ ...prev, hours: "" }));
              }}
            />
            {errors.hours && (
              <p className="text-xs text-destructive mt-1 font-medium">
                {errors.hours}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Format: d = days (8h) · h = hours · m = minutes
            </p>
          </div>

          {/* ── Job / Task cascade ── */}
          <>
            {/* STEP 1 — Job Selection */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  1
                </span>
                Job
                <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedWoId}
                onValueChange={(v) => {
                  setSelectedWoId(v);
                  setSelectedTaskId("");
                  setDescription("");
                  setErrors((prev) => ({
                    ...prev,
                    plan_task: "",
                    description: "",
                  }));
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
                      {wo.job_number || wo.work_order_number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* STEP 2 — Task (filtered to selected Job) */}
            {selectedWoId && (
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    2
                  </span>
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
                  <Select
                    value={selectedTaskId}
                    onValueChange={(v) => {
                      setSelectedTaskId(v);
                      setErrors((prev) => ({ ...prev, plan_task: "" }));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select task" />
                    </SelectTrigger>
                    <SelectContent>
                      {planTasks.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          <div className="flex items-center gap-1.5">
                            {t.component && (
                              <span className="text-[10px] font-mono border rounded px-1">
                                {t.component}
                              </span>
                            )}
                            <span className="truncate max-w-[380px]">
                              {t.task}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {errors.plan_task && (
                  <p className="text-xs text-destructive mt-1 font-medium">
                    {errors.plan_task}
                  </p>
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
                        variant={
                          (SEVERITY_VARIANT[
                            selectedTask.severity.toLowerCase()
                          ] as any) ?? "outline"
                        }
                        className="text-[10px] capitalize"
                      >
                        {selectedTask.severity}
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            )}
          </>

          {/* Comment (manual input required) */}
          <div className="space-y-1.5">
            <Label htmlFor="description">
              Comment <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Please write a comment about the work performed..."
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: "" }));
              }}
              rows={3}
              maxLength={500}
            />
            {errors.description && (
              <p className="text-xs text-destructive mt-1 font-medium">
                {errors.description}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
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
