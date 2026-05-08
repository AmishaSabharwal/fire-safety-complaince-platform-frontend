import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { listSiteVisits } from "@/services/teams";
import { listBuildingSurveys } from "@/services/surveys";
import { listWorkOrders } from "@/services/workOrders";

type ViewMode = "week" | "day" | "month";

interface Assignment {
  type: "survey" | "work_order";
  date: string; // yyyy-MM-dd
}

function toDateOnly(d: Date) {
  return format(d, "yyyy-MM-dd");
}

function buildTimeSlots() {
  // 8:00 -> 18:00 in 1 hour steps (matches the screenshot vibe, keeps UI lightweight)
  const slots: { label: string; value: string }[] = [];
  for (let hour = 8; hour <= 18; hour++) {
    const hh = String(hour).padStart(2, "0");
    slots.push({
      label: hour === 12 ? "12 PM" : hour < 12 ? `${hour} AM` : `${hour - 12} PM`,
      value: `${hh}:00`,
    });
  }
  return slots;
}

const TIME_SLOTS = buildTimeSlots();

export function ScheduleCalendar({
  userIds,
  selectedDate,
  onSelectDate,
  className,
}: {
  userIds: string[];
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  className?: string;
}) {
  const [view, setView] = useState<ViewMode>("week");
  const [cursorDate, setCursorDate] = useState<Date>(selectedDate);

  const range = useMemo(() => {
    if (view === "day") {
      const day = toDateOnly(cursorDate);
      return { start: day, end: day };
    }
    if (view === "month") {
      return {
        start: format(startOfMonth(cursorDate), "yyyy-MM-dd"),
        end: format(endOfMonth(cursorDate), "yyyy-MM-dd"),
      };
    }
    // week
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    const end = endOfWeek(cursorDate, { weekStartsOn: 1 });
    return { start: format(start, "yyyy-MM-dd"), end: format(end, "yyyy-MM-dd") };
  }, [cursorDate, view]);

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ["schedule-calendar", userIds, range.start, range.end],
    queryFn: async (): Promise<Assignment[]> => {
      if (!userIds.length) return [];
      const results: Assignment[] = [];

      const surveys = await listBuildingSurveys({ date_from: range.start, date_to: range.end });
      surveys
        .filter((s: any) => userIds.includes(String(s.surveyor_id)))
        .forEach((s: any) => {
          if (!s?.survey_date) return;
          results.push({ type: "survey", date: String(s.survey_date).slice(0, 10) });
        });

      const visits = await listSiteVisits({ date_from: range.start, date_to: range.end });
      visits
        .filter((v: any) => userIds.includes(String(v.user)))
        .forEach((v: any) => {
          if (!v?.scheduled_date) return;
          results.push({ type: v.visit_type === "survey" ? "survey" : "work_order", date: String(v.scheduled_date).slice(0, 10) });
        });

      const workOrders = await listWorkOrders({ status: "in_progress,created" });
      workOrders
        .filter((wo: any) => wo.assigned_to && userIds.includes(String(wo.assigned_to)))
        .forEach((wo: any) => {
          if (!wo?.due_date) return;
          const dateOnly = format(new Date(wo.due_date), "yyyy-MM-dd");
          if (dateOnly >= range.start && dateOnly <= range.end) results.push({ type: "work_order", date: dateOnly });
        });

      return results;
    },
    enabled: userIds.length > 0,
    retry: 1,
  });

  const assignmentDates = useMemo(() => {
    const map = new Map<string, number>();
    assignments.forEach((a) => map.set(a.date, (map.get(a.date) || 0) + 1));
    return map;
  }, [assignments]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursorDate]);

  const headerLabel = useMemo(() => {
    if (view === "day") return format(cursorDate, "dd MMM yyyy");
    if (view === "month") return format(cursorDate, "MMMM yyyy");
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    const end = endOfWeek(cursorDate, { weekStartsOn: 1 });
    return `${format(start, "dd MMM")} \u2013 ${format(end, "dd MMM yyyy")}`;
  }, [cursorDate, view]);

  const goPrev = () => {
    if (view === "day") setCursorDate((d) => addDays(d, -1));
    else if (view === "month") setCursorDate((d) => addMonths(d, -1));
    else setCursorDate((d) => addWeeks(d, -1));
  };
  const goNext = () => {
    if (view === "day") setCursorDate((d) => addDays(d, 1));
    else if (view === "month") setCursorDate((d) => addMonths(d, 1));
    else setCursorDate((d) => addWeeks(d, 1));
  };

  const selectedDateOnly = toDateOnly(selectedDate);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            className="h-8 w-8 rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 grid place-items-center"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-xs font-black text-gray-900">{headerLabel}</div>
          <button
            type="button"
            onClick={goNext}
            className="h-8 w-8 rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 grid place-items-center"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <ToggleGroup
          type="single"
          value={view}
          onValueChange={(v) => {
            const next = (v as ViewMode) || "week";
            setView(next);
            setCursorDate(selectedDate);
          }}
          className="rounded-md border border-gray-200 bg-white p-0.5"
        >
          <ToggleGroupItem value="week" className="h-8 px-3 text-xs font-bold data-[state=on]:bg-blue-50 data-[state=on]:text-blue-700">
            Week
          </ToggleGroupItem>
          <ToggleGroupItem value="day" className="h-8 px-3 text-xs font-bold data-[state=on]:bg-blue-50 data-[state=on]:text-blue-700">
            Day
          </ToggleGroupItem>
          <ToggleGroupItem value="month" className="h-8 px-3 text-xs font-bold data-[state=on]:bg-blue-50 data-[state=on]:text-blue-700">
            Month
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {userIds.length === 0 ? (
        <div className="rounded-md border border-gray-200 bg-gray-50 p-6 text-xs text-gray-500">
          Select a team or individual to view availability.
        </div>
      ) : view === "month" ? (
        <div className="rounded-md border border-gray-200 bg-white">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(d) => d && onSelectDate(d)}
            month={cursorDate}
            onMonthChange={setCursorDate}
            modifiers={{
              busy: Array.from(assignmentDates.keys()).map((d) => new Date(d + "T00:00:00")),
            }}
            modifiersClassNames={{
              busy: "bg-orange-500/10 text-orange-700 rounded-md",
            }}
            className="w-full p-4 pointer-events-auto"
            classNames={{
              caption: "hidden",
              nav: "hidden",
              months: "w-full",
              month: "w-full space-y-4",
              table: "w-full border-collapse",
              head_row: "grid grid-cols-7",
              head_cell: "w-full text-center text-muted-foreground rounded-md font-normal text-[0.8rem]",
              row: "grid grid-cols-7 w-full mt-2",
              cell: "w-full h-20 p-1 text-center text-sm relative focus-within:relative focus-within:z-20",
              day: cn("h-full w-full rounded-md justify-start items-start px-2 py-1 font-medium text-left hover:bg-gray-50"),
            }}
          />
          <div className="flex items-center gap-4 px-3 pb-3 text-xs text-gray-500">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-green-500/70" />
              Available
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500/70" />
              Busy
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-gray-200 bg-white overflow-hidden">
          {/* Week/Day timetable */}
          <div className="grid" style={{ gridTemplateColumns: view === "day" ? "72px 1fr" : "72px repeat(7, minmax(0, 1fr))" }}>
            <div className="border-b border-gray-200 bg-gray-50" />
            {(view === "day" ? [cursorDate] : weekDays).map((d) => {
              const dateOnly = toDateOnly(d);
              const isSelected = dateOnly === selectedDateOnly;
              return (
                <button
                  key={dateOnly}
                  type="button"
                  onClick={() => onSelectDate(d)}
                  className={cn(
                    "border-b border-gray-200 px-3 py-2 text-left hover:bg-gray-50 transition-colors",
                    isSelected ? "bg-blue-50" : "bg-gray-50"
                  )}
                >
                  <div className="text-[11px] font-black text-gray-900">{format(d, "EEE")}</div>
                  <div className={cn("text-[10px] font-bold", isSelected ? "text-blue-700" : "text-gray-500")}>
                    {format(d, "dd MMM")}
                  </div>
                </button>
              );
            })}

            {TIME_SLOTS.map((slot) => (
              <div key={slot.value} className="contents">
                <div className="border-b border-gray-100 bg-gray-50 px-3 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {slot.label}
                </div>
                {(view === "day" ? [cursorDate] : weekDays).map((d) => {
                  const dateOnly = toDateOnly(d);
                  const busyCount = assignmentDates.get(dateOnly) || 0;
                  const isSelected = dateOnly === selectedDateOnly;
                  const isBusy = busyCount > 0;
                  return (
                    <div
                      key={`${dateOnly}-${slot.value}`}
                      className={cn(
                        "border-b border-gray-100 border-l border-gray-100 px-2 py-2 min-h-[48px]",
                        isSelected ? "bg-blue-50/30" : "bg-white"
                      )}
                    >
                      {slot.value === "09:00" && (
                        <div
                          className={cn(
                            "rounded-md px-2 py-1 text-[10px] font-bold border inline-flex items-center gap-2",
                            isBusy
                              ? "bg-orange-500/5 border-orange-500/20 text-orange-700"
                              : "bg-green-500/5 border-green-500/20 text-green-700"
                          )}
                        >
                          <span>{isBusy ? "Busy" : "Available"}</span>
                          {isBusy && <span className="text-orange-500/70">({busyCount})</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 px-3 py-3 text-xs text-gray-500 border-t border-gray-100 bg-white">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-green-500/70" />
              Available
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500/70" />
              Busy
            </div>
            {isLoading && <div className="ml-auto text-xs text-gray-400">Loading…</div>}
          </div>
        </div>
      )}
    </div>
  );
}
