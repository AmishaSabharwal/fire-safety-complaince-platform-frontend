import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  createTimesheet,
  updateTimesheet,
  listTimesheets,
} from "@/services/timesheets";
import { listBuildingSurveys } from "@/services/surveys";
import { listWorkOrders } from "@/services/workOrders";
import { listQuotations } from "@/services/quotations";
import { useQueryClient } from "@tanstack/react-query";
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
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIVITY_TYPES = [
  { value: "survey", label: "Survey" },
  { value: "work_order", label: "Work Order" },
  { value: "quotation", label: "Quotation" },
  { value: "qa_review", label: "QA Review" },
  { value: "site_work", label: "Site Work" },
  { value: "admin", label: "Admin" },
  { value: "other", label: "Other" },
];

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
  } | null;
}

interface ReferenceOption {
  id: string;
  label: string;
}

export const TimesheetEntryDialog = ({
  open,
  onOpenChange,
  defaultDate,
  editEntry,
}: TimesheetEntryDialogProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [date, setDate] = useState<Date>(defaultDate || new Date());
  const [hours, setHours] = useState("1");
  const [activityType, setActivityType] = useState("survey");
  const [referenceId, setReferenceId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [references, setReferences] = useState<ReferenceOption[]>([]);
  const [loadingRefs, setLoadingRefs] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editEntry) {
      setDate(new Date(editEntry.date));
      setHours(String(editEntry.hours));
      setActivityType(editEntry.activity_type);
      setReferenceId(editEntry.reference_id || "");
      setDescription(editEntry.description || "");
    } else {
      setDate(defaultDate || new Date());
      setHours("1");
      setActivityType("survey");
      setReferenceId("");
      setDescription("");
    }
  }, [editEntry, defaultDate, open]);

  useEffect(() => {
    if (!open) return;
    const fetchReferences = async () => {
      setLoadingRefs(true);
      setReferences([]);
      try {
        if (activityType === "survey") {
          const surveys = await listBuildingSurveys();
          setReferences(
            surveys.slice(0, 50).map((s: any) => ({
              id: s.id,
              label: `${s.building_name || "Building"} — ${format(new Date(s.survey_date), "dd MMM yyyy")}`,
            })),
          );
        } else if (activityType === "work_order") {
          const workOrders = await listWorkOrders();
          setReferences(
            workOrders.slice(0, 50).map((w: any) => ({
              id: w.id,
              label: `WO — ${w.description?.substring(0, 40) || w.status} (${format(new Date(w.created_at), "dd MMM")})`,
            })),
          );
        } else if (activityType === "quotation") {
          const quotations = await listQuotations();
          setReferences(
            quotations.slice(0, 50).map((q: any) => ({
              id: q.id,
              label: `${q.quotation_number} (${q.status})`,
            })),
          );
        }
      } catch (e) {
        console.error(e);
      }
      setLoadingRefs(false);
    };
    fetchReferences();
  }, [activityType, open]);

  const handleSave = async () => {
    if (!user) return;
    const numHours = parseFloat(hours);
    if (isNaN(numHours) || numHours <= 0 || numHours > 24) {
      toast.error("Please enter valid hours (0.25–24)");
      return;
    }

    // Daily hours validation
    try {
      const dateStr = format(date, "yyyy-MM-dd");
      const existingEntries = await listTimesheets({
        user: user.id,
        date_from: dateStr,
        date_to: dateStr,
      });

      const existingHours = (existingEntries || [])
        .filter((e: any) => !editEntry || e.id !== editEntry.id)
        .reduce((sum: number, e: any) => sum + Number(e.hours), 0);

      const totalForDay = existingHours + numHours;

      if (totalForDay > 24) {
        toast.error(
          `Cannot exceed 24h per day. You already have ${existingHours}h logged for this date.`,
        );
        return;
      }
      if (totalForDay > 12) {
        // Soft warning but allow
        toast.warning(
          `Total hours for ${dateStr} will be ${totalForDay}h — that's above 12h.`,
        );
      }
    } catch (e) {
      console.error("Validation check failed", e);
    }

    setSaving(true);
    try {
      const payload = {
        date: format(date, "yyyy-MM-dd"),
        hours: numHours,
        activity_type: activityType,
        related_survey:
          activityType === "survey" && referenceId ? referenceId : null,
        related_work_order:
          activityType === "work_order" && referenceId ? referenceId : null,
        related_quotation:
          activityType === "quotation" && referenceId ? referenceId : null,
        description: description || null,
        status: "draft" as const,
      };

      if (editEntry) {
        await updateTimesheet(editEntry.id, payload);
        toast.success("Entry updated");
      } else {
        await createTimesheet(payload);
        toast.success("Time entry saved");
      }
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editEntry ? "Edit Time Entry" : "Log Time"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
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

          <div className="space-y-2">
            <Label>Activity Type</Label>
            <Select value={activityType} onValueChange={setActivityType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACTIVITY_TYPES.map((a) => (
                  <SelectItem key={a.value} value={a.value}>
                    {a.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {["survey", "work_order", "quotation"].includes(activityType) && (
            <div className="space-y-2">
              <Label>Reference</Label>
              <Select value={referenceId} onValueChange={setReferenceId}>
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      loadingRefs ? "Loading..." : "Select reference (optional)"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {references.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Hours</Label>
            <Input
              type="number"
              step="0.25"
              min="0.25"
              max="24"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              placeholder="What did you work on?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : editEntry ? "Update" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
