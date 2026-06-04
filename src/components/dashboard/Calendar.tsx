"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  addDays,
  format,
  startOfWeek,
  subWeeks,
  addWeeks,
  isSameDay,
  startOfMonth,
  endOfMonth,
  endOfWeek,
  eachDayOfInterval,
  subMonths,
  addMonths,
} from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type CalendarType = "surveyor" | "team" | "member";
type ViewType = "today" | "week" | "month";

interface CalendarEvent {
  id: number | string;
  title: string;
  description: string;
  date?: string; // for simple date-only events
  start?: string; // ISO string
  end?: string; // ISO string
  status?: string;
  className?: string;
  url?: string;
}

/* ================= HELPERS ================= */

const formatLocalDate = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const date = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
};

const getDateOnly = (val: string | Date) => {
  if (!val) return "";
  if (val instanceof Date) {
    return formatLocalDate(val);
  }
  if (typeof val === "string") {
    if (val.length === 10 && !val.includes("T")) {
      return val;
    }
    return formatLocalDate(new Date(val));
  }
  return "";
};

const getTimeFromISO = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const mapEventClass = (className?: string, status?: string) => {
  if (className) {
    switch (className) {
      case "bg-gradient-warning":
        return "bg-orange-100 text-orange-700 border-orange-200";
      case "bg-gradient-success":
        return "bg-green-100 text-green-700 border-green-200";
      case "bg-gradient-danger":
        return "bg-red-100 text-red-700 border-red-200";
    }
  }
  if (status) {
    switch (status) {
      case "submitted":
        return "bg-green-100 text-green-700 border-green-200";
      case "draft":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
    }
  }
  return "bg-orange-100 text-orange-700 border-orange-200";
};

/* ================= COMPONENT ================= */

// Static tab definition — single source of truth for all calendar tab labels.
// Filtered below based on the allowedTypes prop passed from the parent.
const ALL_CALENDAR_TABS = [
  { key: "surveyor" as CalendarType, label: "Surveyor" },
  { key: "team" as CalendarType, label: "Team" },
  { key: "member" as CalendarType, label: "Members" },
];

export const Calendar = ({
  events,
  onViewChange,
  allowedTypes = ["surveyor", "team", "member"], // default: all tabs visible
}: {
  events: CalendarEvent[];
  onViewChange: (v: CalendarType) => void;
  allowedTypes?: CalendarType[]; // roles restrict this list
}) => {
  // Derive the tabs this role may see — using .filter() (lambda-style, no for loop)
  const visibleTabs = ALL_CALENDAR_TABS.filter((tab) =>
    allowedTypes.includes(tab.key),
  );

  const [view, setView] = useState<ViewType>("week");
  // Initialise to the first tab the role is permitted to see
  const [calendarType, setCalendarType] = useState<CalendarType>(
    allowedTypes[0] ?? "surveyor",
  );
  const [currentDate, setCurrentDate] = useState(new Date());
  const navigate = useNavigate();

  const handleCalendarChange = (type: CalendarType) => {
    setCalendarType(type);
    onViewChange(type);
  };

  // Calculate calendar grid days based on view mode
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);

  const weekStart = startOfWeek(
    view === "month" ? monthStart : currentDate,
    { weekStartsOn: 1 }, // Monday start
  );

  const calendarEnd =
    view === "month"
      ? endOfWeek(monthEnd, { weekStartsOn: 1 })
      : addDays(weekStart, 6);

  const calendarDays = eachDayOfInterval({
    start: weekStart,
    end: calendarEnd,
  });

  /* ---- events per day ---- */
  const getEventsForDate = (dateStr: string) =>
    events.filter((e) => {
      if (e.date) return e.date === dateStr;
      if (e.start && e.end)
        return getDateOnly(e.start) <= dateStr && getDateOnly(e.end) >= dateStr;
      return false;
    });

  /* ---- navigation ---- */
  const prev = () =>
    setCurrentDate((prev) =>
      view === "month" ? subMonths(prev, 1) : subWeeks(prev, 1),
    );
  const next = () =>
    setCurrentDate((prev) =>
      view === "month" ? addMonths(prev, 1) : addWeeks(prev, 1),
    );
  const today = () => setCurrentDate(new Date());

  /* ================= RENDER ================= */
  return (
    <div
      className={cn(
        "bg-white rounded-xl border p-6 flex flex-col shadow-sm",
        view === "month" ? "h-[820px]" : "",
      )}
    >
      {/* ── TOP BAR ── */}
      <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
        <div className="flex flex-col gap-1 min-w-[200px]">
          <h2 className="text-xl font-bold text-foreground">
            {format(currentDate, "MMMM yyyy")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {calendarType === "surveyor" && "Surveyor assigned schedule"}
            {calendarType === "team" && "All teams assigned calendar"}
            {calendarType === "member" && "Individual member schedule"}
          </p>
        </div>

        {/* CALENDAR TYPE TAB — renders only the tabs in visibleTabs (role-filtered) */}
        {visibleTabs.length > 0 && (
          <div className="flex items-center bg-muted rounded-full p-1">
            {visibleTabs.map((tab) => (
              <Button
                key={tab.key}
                variant="ghost"
                size="sm"
                onClick={() => handleCalendarChange(tab.key)}
                className={cn(
                  "h-7 text-xs rounded-full px-4 transition-all",
                  calendarType === tab.key
                    ? "bg-background shadow-sm text-foreground hover:bg-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        )}

        {/* VIEW TABS & NAV ARROWS */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-muted rounded-md p-1">
            <Button
              type="button"
              variant={view === "today" ? "default" : "ghost"}
              size="sm"
              onClick={() => {
                setView("today");
                today();
              }}
              className={cn(
                "h-7 text-xs capitalize",
                view === "today" ? "shadow-sm" : "",
              )}
            >
              Today
            </Button>
            <Button
              type="button"
              variant={view === "week" ? "default" : "ghost"}
              size="sm"
              onClick={() => setView("week")}
              className={cn(
                "h-7 text-xs capitalize",
                view === "week" ? "shadow-sm" : "",
              )}
            >
              Week
            </Button>
            <Button
              type="button"
              variant={view === "month" ? "default" : "ghost"}
              size="sm"
              onClick={() => setView("month")}
              className={cn(
                "h-7 text-xs capitalize",
                view === "month" ? "shadow-sm" : "",
              )}
            >
              Month
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={prev}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={next}
              className="h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ================= TODAY ================= */}
      {view === "today" && (
        <div className="space-y-3 h-full overflow-y-auto mt-4 min-h-[400px]">
          <h3 className="font-semibold text-gray-700">
            {format(currentDate, "EEEE, d MMM yyyy")}
          </h3>

          {getEventsForDate(getDateOnly(currentDate)).length === 0 ? (
            <p className="text-gray-400">No events today</p>
          ) : (
            getEventsForDate(getDateOnly(currentDate)).map((e) => (
              <div
                key={e.id}
                onClick={() => e.url && navigate(`/building-survey${e.url}/`)}
                className={cn(
                  "p-3 rounded-md border text-sm cursor-pointer hover:opacity-90 transition",
                  mapEventClass(e.className, e.status),
                )}
              >
                <div className="font-semibold text-sm">
                  {e.start && getTimeFromISO(e.start)} {e.title}
                </div>
                <div className="text-xs opacity-90">{e.description}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ================= WEEK ================= */}
      {view === "week" && (
        <div className="grid grid-cols-7 border rounded-xl bg-card overflow-hidden shadow-sm mt-4">
          {calendarDays.map((day, i) => {
            const dateStr = getDateOnly(day);
            const isToday = isSameDay(day, new Date());
            const dayEvents = getEventsForDate(dateStr);

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[400px] p-2 flex flex-col transition-colors hover:bg-muted/50",
                  i < 6 && "border-r",
                  (i === 5 || i === 6) && "bg-muted/30", // Sat & Sun
                )}
              >
                <div className="text-center pb-2 mb-2">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {format(day, "EEE")}
                  </span>
                  <div
                    className={cn(
                      "text-sm font-bold mt-1 min-w-[2rem] px-2 h-8 flex items-center justify-center mx-auto rounded-full whitespace-nowrap",
                      isToday
                        ? "bg-foreground text-background"
                        : "text-foreground",
                    )}
                  >
                    {format(day, "d")}{" "}
                    <span className="text-[10px] font-normal ml-1">
                      {format(day, "MMM")}
                    </span>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-1.5 no-scrollbar">
                  {dayEvents.map((e) => (
                    <div
                      key={e.id}
                      onClick={() =>
                        e.url && navigate(`/building-survey${e.url}/`)
                      }
                      className={cn(
                        "p-2 rounded-md border text-xs shadow-sm cursor-pointer hover:opacity-90 transition",
                        mapEventClass(e.className, e.status),
                      )}
                    >
                      {e.start && (
                        <div className="font-bold text-[10px] mb-0.5">
                          {getTimeFromISO(e.start)}
                        </div>
                      )}
                      <div className="font-semibold truncate">{e.title}</div>
                      <div className="opacity-80 mt-0.5 truncate text-[10px]">
                        {e.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MONTH ================= */}
      {view === "month" && (
        <div className="border rounded-xl bg-card overflow-hidden shadow-sm flex flex-col h-full mt-4">
          <div className="grid grid-cols-7 border-b bg-muted/20 shrink-0">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="text-center py-2">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {d}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 flex-1">
            {calendarDays.map((day, i) => {
              const dateStr = getDateOnly(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameDay(
                startOfMonth(day),
                startOfMonth(currentDate),
              );
              const dayEvents = getEventsForDate(dateStr);

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "p-1.5 flex flex-col transition-colors hover:bg-muted/50 border-b border-r h-full overflow-hidden",
                    (i + 1) % 7 === 0 && "border-r-0",
                    !isCurrentMonth && "bg-muted/30 opacity-60",
                  )}
                >
                  <div
                    className={cn(
                      "w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium mb-1",
                      isToday
                        ? "bg-foreground text-background"
                        : "text-foreground",
                    )}
                  >
                    {format(day, "d")}
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-1 no-scrollbar">
                    {dayEvents.slice(0, 3).map((e) => (
                      <div
                        key={e.id}
                        onClick={() =>
                          e.url && navigate(`/building-survey${e.url}/`)
                        }
                        className={cn(
                          "px-2 py-3.0 rounded-md text-[20px] font-semibold truncate mb-1 border cursor-pointer hover:opacity-90 transition shadow-sm",
                          mapEventClass(e.className, e.status),
                        )}
                      >
                        {e.start
                          ? `${getTimeFromISO(e.start)} ${e.title}`
                          : e.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] text-muted-foreground px-1 font-medium">
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
