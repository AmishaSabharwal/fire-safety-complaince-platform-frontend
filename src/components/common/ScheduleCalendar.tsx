import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  isAfter,
  isBefore,
  format,
  startOfMonth,
  startOfWeek,
  startOfDay,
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
      label:
        hour === 12 ? "12 PM" : hour < 12 ? `${hour} AM` : `${hour - 12} PM`,
      value: `${hh}:00`,
    });
  }
  return slots;
}

const TIME_SLOTS = buildTimeSlots();

export function ScheduleCalendar({
  userIds,
  selectable = true,
  selectedRange = { from: undefined, to: undefined },
  onSelectRange = () => {},
  minDate,
  className,
}: {
  userIds: string[];
  selectable?: boolean;
  selectedRange?: { from?: Date | undefined; to?: Date | undefined };
  onSelectRange?: (r: {
    from?: Date | undefined;
    to?: Date | undefined;
  }) => void;
  minDate?: Date;
  className?: string;
}) {
  const effectiveRange = selectable
    ? selectedRange
    : { from: undefined, to: undefined };
  const effectiveOnSelectRange = selectable ? onSelectRange : () => {};
  const [view, setView] = useState<ViewMode>("month");
  const [cursorDate, setCursorDate] = useState<Date>(
    effectiveRange.from ?? new Date(),
  );
  const effectiveMinDate = useMemo(
    () => startOfDay(minDate ?? new Date()),
    [minDate],
  );

  const rangeFrom = effectiveRange?.from;
  const rangeTo = effectiveRange?.to;
  const rangeFromStr = rangeFrom ? toDateOnly(rangeFrom) : null;
  const rangeToStr = rangeTo ? toDateOnly(rangeTo) : null;

  const isInSelectedRange = (d: Date) => {
    const ds = toDateOnly(d);
    if (!rangeFromStr) return false;
    if (!rangeToStr) return ds === rangeFromStr;
    return ds >= rangeFromStr && ds <= rangeToStr;
  };

  const isRangeStart = (d: Date) =>
    rangeFromStr ? toDateOnly(d) === rangeFromStr : false;
  const isRangeEnd = (d: Date) =>
    rangeToStr ? toDateOnly(d) === rangeToStr : false;

  const pickDate = (d: Date) => {
    if (!selectable) return;
    if (isBefore(startOfDay(d), effectiveMinDate)) return;
    if (!effectiveRange?.from || effectiveRange.to) {
      effectiveOnSelectRange({ from: d, to: undefined });
      setCursorDate(d);
      return;
    }
    const from = effectiveRange.from;
    if (isBefore(d, from)) effectiveOnSelectRange({ from: d, to: from });
    else if (isAfter(d, from)) effectiveOnSelectRange({ from, to: d });
    else effectiveOnSelectRange({ from, to: undefined });
    setCursorDate(d);
  };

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
    return {
      start: format(start, "yyyy-MM-dd"),
      end: format(end, "yyyy-MM-dd"),
    };
  }, [cursorDate, view]);

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ["schedule-calendar", userIds, range.start, range.end],
    queryFn: async (): Promise<Assignment[]> => {
      if (!userIds.length) return [];
      const results: Assignment[] = [];

      const surveys = await listBuildingSurveys({
        date_from: range.start,
        date_to: range.end,
      });
      surveys
        .filter((s: any) => userIds.includes(String(s.surveyor_id)))
        .forEach((s: any) => {
          if (!s?.survey_date) return;
          results.push({
            type: "survey",
            date: String(s.survey_date).slice(0, 10),
          });
        });

      const visits = await listSiteVisits({
        date_from: range.start,
        date_to: range.end,
      });
      visits
        .filter((v: any) => userIds.includes(String(v.user)))
        .forEach((v: any) => {
          if (!v?.scheduled_date) return;
          results.push({
            type: v.visit_type === "survey" ? "survey" : "work_order",
            date: String(v.scheduled_date).slice(0, 10),
          });
        });

      const workOrders = await listWorkOrders({
        status: ["in_progress", "created"],
      });
      workOrders
        .filter(
          (wo: any) =>
            wo.assigned_to && userIds.includes(String(wo.assigned_to)),
        )
        .forEach((wo: any) => {
          if (!wo?.due_date) return;
          const dateOnly = format(new Date(wo.due_date), "yyyy-MM-dd");
          if (dateOnly >= range.start && dateOnly <= range.end)
            results.push({ type: "work_order", date: dateOnly });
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
            setCursorDate(effectiveRange.from ?? new Date());
          }}
          className="rounded-md border border-gray-200 bg-white p-0.5"
        >
          <ToggleGroupItem
            value="week"
            className="h-8 px-3 text-xs font-bold data-[state=on]:bg-blue-50 data-[state=on]:text-blue-700"
          >
            Week
          </ToggleGroupItem>
          <ToggleGroupItem
            value="day"
            className="h-8 px-3 text-xs font-bold data-[state=on]:bg-blue-50 data-[state=on]:text-blue-700"
          >
            Day
          </ToggleGroupItem>
          <ToggleGroupItem
            value="month"
            className="h-8 px-3 text-xs font-bold data-[state=on]:bg-blue-50 data-[state=on]:text-blue-700"
          >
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
            mode={selectable ? "range" : "single"}
            selected={selectable ? (effectiveRange as any) : undefined}
            disabled={selectable ? { before: effectiveMinDate } : undefined}
            onSelect={(r: any) => {
              if (!selectable) return;
              if (!r?.from) return;
              if (isBefore(startOfDay(r.from), effectiveMinDate)) return;
              effectiveOnSelectRange({ from: r.from, to: r.to });
              setCursorDate(r.from);
            }}
            month={cursorDate}
            onMonthChange={setCursorDate}
            modifiers={{
              busy: Array.from(assignmentDates.keys()).map(
                (d) => new Date(d + "T00:00:00"),
              ),
            }}
            modifiersClassNames={{
              busy: "bg-orange-500/10 rounded-md",
            }}
            className="w-full p-4 pointer-events-auto"
            classNames={{
              caption: "hidden",
              nav: "hidden",
              months: "w-full",
              month: "w-full space-y-4",
              table: "w-full border-collapse",
              head_row: "grid grid-cols-7",
              head_cell:
                "w-full text-center text-muted-foreground rounded-md font-normal text-[0.8rem]",
              row: "grid grid-cols-7 w-full mt-2",
              cell: "w-full h-20 p-1 text-center text-sm relative focus-within:relative focus-within:z-20",
              day: cn(
                "h-full w-full rounded-md justify-start items-start px-2 py-1 font-medium text-left hover:bg-gray-50",
                "text-gray-900",
              ),
              day_selected: "!text-gray-900",
              ...(selectable
                ? {
                    day_range_start:
                      "bg-green-500/15 border border-green-500/30 !text-gray-900 hover:bg-green-500/20 focus:bg-green-500/20 rounded-md",
                    day_range_end:
                      "bg-red-500/15 border border-red-500/30 !text-gray-900 hover:bg-red-500/20 focus:bg-red-500/20 rounded-md",
                    day_range_middle:
                      "bg-blue-500/10 !text-gray-900 hover:bg-blue-500/15 focus:bg-blue-500/15 rounded-md",
                  }
                : {}),
            }}
          />
          <div className="flex items-center gap-4 px-3 pb-3 text-xs text-gray-500">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500/70" />
              Busy
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-gray-200 bg-white overflow-hidden">
          {/* Week/Day timetable */}
          <div
            className="grid"
            style={{
              gridTemplateColumns:
                view === "day" ? "72px 1fr" : "72px repeat(7, minmax(0, 1fr))",
            }}
          >
            <div className="border-b border-gray-200 bg-gray-50" />
            {(view === "day" ? [cursorDate] : weekDays).map((d) => {
              const dateOnly = toDateOnly(d);
              const inRange = selectable ? isInSelectedRange(d) : false;
              const start = selectable ? isRangeStart(d) : false;
              const end = selectable ? isRangeEnd(d) : false;
              const headerClass = cn(
                "border-b border-gray-200 px-3 py-2 text-left transition-colors",
                selectable
                  ? "hover:bg-gray-50 cursor-pointer"
                  : "cursor-default",
                inRange ? "bg-blue-50" : "bg-gray-50",
              );
              const content = (
                <>
                  <div className="text-[11px] font-black text-gray-900">
                    {format(d, "EEE")}
                  </div>
                  <div
                    className={cn(
                      "text-[10px] font-bold",
                      inRange ? "text-blue-700" : "text-gray-500",
                    )}
                  >
                    {format(d, "dd MMM")}{" "}
                    {start ? "• Start" : end ? "• End" : ""}
                  </div>
                </>
              );
              return selectable ? (
                <button
                  key={dateOnly}
                  type="button"
                  onClick={() => pickDate(d)}
                  className={headerClass}
                >
                  {content}
                </button>
              ) : (
                <div key={dateOnly} className={headerClass}>
                  {content}
                </div>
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
                  const inRange = selectable ? isInSelectedRange(d) : false;
                  const isBusy = busyCount > 0;
                  return (
                    <div
                      key={`${dateOnly}-${slot.value}`}
                      className={cn(
                        "border-b border-gray-100 border-l border-gray-100 px-2 py-2 min-h-[48px]",
                        inRange ? "bg-blue-50/30" : "bg-white",
                      )}
                    >
                      {slot.value === "09:00" && (
                        <div
                          className={cn(
                            "rounded-md px-2 py-1 text-[10px] font-bold border inline-flex items-center gap-2",
                            isBusy
                              ? "bg-orange-500/5 border-orange-500/20 text-orange-700"
                              : "bg-green-500/5 border-green-500/20 text-green-700",
                          )}
                        >
                          <span>{isBusy ? "Busy" : "Available"}</span>
                          {isBusy && (
                            <span className="text-orange-500/70">
                              ({busyCount})
                            </span>
                          )}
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
            {isLoading && (
              <div className="ml-auto text-xs text-gray-400">Loading…</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
