import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { listSiteVisits } from "@/services/teams";
import { listBuildingSurveys } from "@/services/surveys";
import { listWorkOrders } from "@/services/workOrders";
import { cn } from "@/lib/utils";
import { ClipboardCheck, Wrench } from "lucide-react";

interface AvailabilityCalendarProps {
  userIds: string[];
  selectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  mode?: "single" | "display";
  className?: string;
}

interface Assignment {
  type: "survey" | "work_order";
  date: string;
  buildingName: string;
  detail: string;
}

export function AvailabilityCalendar({
  userIds,
  selectedDate,
  onSelectDate,
  mode = "single",
  className,
}: AvailabilityCalendarProps) {
  const [viewMonth, setViewMonth] = useState<Date>(selectedDate || new Date());

  const monthStart = format(startOfMonth(viewMonth), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(viewMonth), "yyyy-MM-dd");

  const { data: assignments = [] } = useQuery({
    queryKey: ["availability", userIds, monthStart, monthEnd],
    queryFn: async (): Promise<Assignment[]> => {
      if (userIds.length === 0) return [];
      const results: Assignment[] = [];

      // Fetch building surveys for these users in this month
      const surveys = await listBuildingSurveys({
        date_from: monthStart,
        date_to: monthEnd,
      });

      surveys
        .filter((s: any) => userIds.includes(s.surveyor_id))
        .forEach((s: any) => {
          results.push({
            type: "survey",
            date: s.survey_date,
            buildingName: s.building_name || "Unknown",
            detail: s.status,
          });
        });

      // Fetch site visits for these users in this month
      const visits = await listSiteVisits({
        date_from: monthStart,
        date_to: monthEnd,
      });

      visits
        .filter((v: any) => userIds.includes(v.user))
        .forEach((v: any) => {
          results.push({
            type: v.visit_type === "survey" ? "survey" : "work_order",
            date: v.scheduled_date,
            buildingName: v.building_name || "Unknown",
            detail: v.notes || v.visit_type,
          });
        });

      // Fetch work orders assigned to these users
      const workOrders = await listWorkOrders({
        status: ["in_progress", "created"],
      });

      workOrders
        .filter((wo: any) => wo.assigned_to && userIds.includes(wo.assigned_to))
        .forEach((wo: any) => {
          const woDate = wo.due_date
            ? format(new Date(wo.due_date), "yyyy-MM-dd")
            : null;
          if (woDate && woDate >= monthStart && woDate <= monthEnd) {
            results.push({
              type: "work_order",
              date: woDate,
              buildingName: wo.building_name || "Unknown",
              detail: wo.description || wo.status,
            });
          }
        });

      return results;
    },
    enabled: userIds.length > 0,
  });

  const dateAssignmentMap = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    assignments.forEach((a) => {
      const existing = map.get(a.date) || [];
      existing.push(a);
      map.set(a.date, existing);
    });
    return map;
  }, [assignments]);

  const surveyDates = useMemo(
    () =>
      assignments
        .filter((a) => a.type === "survey")
        .map((a) => new Date(a.date + "T00:00:00")),
    [assignments],
  );
  const woDates = useMemo(
    () =>
      assignments
        .filter((a) => a.type === "work_order")
        .map((a) => new Date(a.date + "T00:00:00")),
    [assignments],
  );

  const selectedDateStr = selectedDate
    ? format(selectedDate, "yyyy-MM-dd")
    : null;
  const selectedAssignments = selectedDateStr
    ? dateAssignmentMap.get(selectedDateStr) || []
    : [];

  return (
    <div className={cn("space-y-3", className)}>
      <Calendar
        mode="single"
        selected={selectedDate}
        onSelect={(date) => date && onSelectDate?.(date)}
        month={viewMonth}
        onMonthChange={setViewMonth}
        disabled={mode === "display"}
        modifiers={{
          survey: surveyDates,
          workOrder: woDates,
        }}
        modifiersClassNames={{
          survey: "availability-survey",
          workOrder: "availability-wo",
        }}
        className={cn("p-3 pointer-events-auto")}
      />

      {/* Legend */}
      <div className="flex items-center gap-4 px-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary" />
          Survey
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-orange-500" />
          Work Order
        </div>
      </div>

      {/* Selected date assignments */}
      {selectedDate && selectedAssignments.length > 0 && (
        <div className="space-y-1.5 px-3">
          <p className="text-xs font-medium text-muted-foreground">
            {format(selectedDate, "dd MMM yyyy")} — {selectedAssignments.length}{" "}
            assignment{selectedAssignments.length !== 1 ? "s" : ""}
          </p>
          {selectedAssignments.map((a, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs border",
                a.type === "survey"
                  ? "bg-primary/5 border-primary/20 text-primary"
                  : "bg-orange-500/5 border-orange-500/20 text-orange-600 dark:text-orange-400",
              )}
            >
              {a.type === "survey" ? (
                <ClipboardCheck className="h-3 w-3 shrink-0" />
              ) : (
                <Wrench className="h-3 w-3 shrink-0" />
              )}
              <span className="truncate font-medium">{a.buildingName}</span>
              <span className="text-muted-foreground ml-auto truncate">
                {a.detail}
              </span>
            </div>
          ))}
        </div>
      )}

      {selectedDate && selectedAssignments.length === 0 && (
        <p className="text-xs text-muted-foreground px-3">
          {format(selectedDate, "dd MMM")} — No existing assignments
        </p>
      )}
    </div>
  );
}
