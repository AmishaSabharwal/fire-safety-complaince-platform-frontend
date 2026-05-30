"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { CardDescription } from "@/components/ui/card"
import { useNavigate } from "react-router-dom"

type CalendarType = "surveyor" | "team" | "member"
type ViewType = "today" | "week" | "month"

interface CalendarEvent {
  id: number | string
  title: string
  description: string
  date?: string       // for simple date-only events
  start?: string      // ISO string
  end?: string        // ISO string
  status?: string
  className?: string
  url?: string
}

/* ================= HELPERS ================= */

const getDateOnly = (iso: string) => new Date(iso).toISOString().split("T")[0]

const getTimeFromISO = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })

const getStartOfWeek = (date: Date) => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  return new Date(d.setDate(diff))
}

const getDaysInWeek = (start: Date) =>
  Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    return d
  })

const mapEventClass = (className?: string, status?: string) => {
  if (className) {
    switch (className) {
      case "bg-gradient-warning": return "bg-orange-500"
      case "bg-gradient-success": return "bg-green-500"
      case "bg-gradient-danger": return "bg-red-500"
    }
  }
  if (status) {
    switch (status) {
      case "submitted": return "bg-green-500"
      case "draft": return "bg-yellow-500"
    }
  }
  return "bg-orange-500"
}

/* ================= COMPONENT ================= */

export const Calendar = ({
  events,
  onViewChange,
}: {
  events: CalendarEvent[]
  onViewChange: (v: CalendarType) => void
}) => {
  const [view, setView] = useState<ViewType>("week")
  const [calendarType, setCalendarType] = useState<CalendarType>("surveyor")
  const [currentDate, setCurrentDate] = useState(new Date())
  const [currentWeekStart, setCurrentWeekStart] = useState(getStartOfWeek(new Date()))
  const navigate = useNavigate()

  const todayStr = new Date().toISOString().split("T")[0]

  const handleCalendarChange = (type: CalendarType) => {
    setCalendarType(type)
    onViewChange(type)
  }

  /* ---- week helpers ---- */
  const weekDays = getDaysInWeek(currentWeekStart)

  /* ---- events per day ---- */
  const getEventsForDate = (dateStr: string) =>
    events.filter((e) => {
      if (e.date) return e.date === dateStr
      if (e.start && e.end)
        return getDateOnly(e.start) <= dateStr && getDateOnly(e.end) >= dateStr
      return false
    })

  /* ---- navigation ---- */
  const prev = () => {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + (view === "month" ? -30 : -7))
    setCurrentDate(d)
    setCurrentWeekStart(getStartOfWeek(d))
  }

  const next = () => {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + (view === "month" ? 30 : 7))
    setCurrentDate(d)
    setCurrentWeekStart(getStartOfWeek(d))
  }

  /* ================= RENDER ================= */
  return (
    <div className="bg-white rounded-lg p-6 flex flex-col h-[820px]">

      {/* ── TOP BAR ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold text-gray-800">
          {currentDate.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        </h2>

        {/* CALENDAR TYPE TAB */}
        <div className="inline-flex bg-gray-100 rounded-xl p-1">
          {[
            { key: "surveyor", label: "Surveyor" },
            { key: "team", label: "Team" },
            { key: "member", label: "Members" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() =>
                handleCalendarChange(tab.key as CalendarType)
              }
              className={`px-4 py-2 text-sm rounded-lg font-medium transition-all
                ${calendarType === tab.key
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-600 hover:text-gray-900"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* VIEW TABS */}
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-200 rounded-md p-1">
            {(["today", "week", "month"] as ViewType[]).map((v) => (
              <button
                key={v}
                onClick={() => {
                  setView(v)
                  setCurrentDate(new Date())
                  setCurrentWeekStart(getStartOfWeek(new Date()))
                }}
                className={`px-3 py-1 text-xs rounded-md capitalize
                ${view === v ? "bg-gray-600 text-white" : "text-gray-700 hover:bg-gray-300"}`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* NAV ARROWS */}
          <div className="flex items-center gap-1">
            <button onClick={prev} className="p-2 rounded-lg hover:bg-gray-200 transition">
              <ChevronLeft size={20} className="text-gray-600" />
            </button>
            <button onClick={next} className="p-2 rounded-lg hover:bg-gray-200 transition">
              <ChevronRight size={20} className="text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      {/* DESCRIPTION */}
      <CardDescription>
        {calendarType === "surveyor" && "Surveyor assigned schedule"}
        {calendarType === "team" && "All teams assigned calendar"}
        {calendarType === "member" && "Individual member schedule"}
      </CardDescription>

      {/* ================= TODAY ================= */}
      {view === "today" && (
        <div className="space-y-3 h-full">
          <h3 className="font-semibold text-gray-700">
            {currentDate.toLocaleDateString("en-GB", {
              weekday: "long", day: "numeric", month: "short", year: "numeric",
            })}
          </h3>

          {getEventsForDate(todayStr).length === 0 ? (
            <p className="text-gray-400">No events today</p>
          ) : (
            getEventsForDate(todayStr).map((e) => (
              <div
                key={e.id}
                onClick={() => e.url && navigate(`/building-survey${e.url}/`)}
                className={`p-3 rounded-lg text-white cursor-pointer hover:opacity-90 transition
                  ${mapEventClass(e.className, e.status)}`}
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
      {/* ================= WEEK ================= */}
      {view === "week" && (
        <div className="border rounded-lg overflow-hidden h-full flex flex-col">
          {/* STICKY HEADERS */}
          <div className="grid grid-cols-7 shrink-0 border-b border-gray-200">
            {weekDays.map((date, i) => {
              const isToday = date.toISOString().split("T")[0] === todayStr
              return (
                <div
                  key={i}
                  className={`border-r border-gray-200 p-3 text-center
              ${isToday ? "bg-yellow-50" : "bg-gray-50"}`}
                >
                  <div className="text-xs font-semibold text-gray-500">
                    {date.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}
                  </div>
                  <div className="text-lg font-bold text-gray-800 mt-1">
                    {date.getDate()}{" "}
                    <span className="text-sm font-medium text-gray-500">
                      {date.toLocaleDateString("en-GB", { month: "short" })}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* CELLS — stretch to fill remaining height */}
          <div className="grid grid-cols-7 flex-1">
            {weekDays.map((date, i) => {
              const dateStr = date.toISOString().split("T")[0]
              const isToday = dateStr === todayStr
              return (
                <div
                  key={i}
                  className={`border-r border-gray-200 p-2 space-y-2 h-full overflow-y-auto
              ${isToday ? "bg-yellow-50" : "bg-white"}`}
                >
                  {getEventsForDate(dateStr).map((e) => (
                    <div
                      key={e.id}
                      onClick={() => e.url && navigate(`/building-survey${e.url}/`)}
                      className={`rounded-md p-2 text-xs text-white cursor-pointer hover:opacity-90 transition
                  ${mapEventClass(e.className, e.status)}`}
                    >
                      {e.start && (
                        <div className="font-bold text-xs">{getTimeFromISO(e.start)}</div>
                      )}
                      <div className="font-semibold mt-1">{e.title}</div>
                      <div className="truncate opacity-90 text-xs">{e.description}</div>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ================= MONTH ================= */}
      {view === "month" && (
        <div className="grid grid-cols-7 border border-gray-200 rounded-lg overflow-hidden">
          {/* DAY HEADERS */}
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div key={day} className="bg-gray-50 border-r border-b border-gray-200 p-3 text-center">
              <div className="text-xs font-semibold text-gray-500">{day.toUpperCase()}</div>
            </div>
          ))}

          {/* DATE CELLS */}
          {Array.from({ length: 42 }).map((_, i) => {
            const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
            const offset = (first.getDay() + 6) % 7   // Monday-first offset
            const d = new Date(first)
            d.setDate(i - offset + 1)

            const dateStr = getDateOnly(d.toISOString())
            const isCurrentMonth = d.getMonth() === currentDate.getMonth()
            const isToday = dateStr === todayStr
            const dayEvents = getEventsForDate(dateStr)

            return (
              <div
                key={i}
                className={`min-h-28 border-r border-b border-gray-200 p-2 space-y-1
                  ${isToday ? "bg-yellow-50" : isCurrentMonth ? "bg-white" : "bg-gray-50"}`}
              >
                <div className={`text-sm font-semibold ${isCurrentMonth ? "text-gray-800" : "text-gray-400"}`}>
                  {d.getDate()}
                </div>
                {dayEvents.slice(0, 2).map((e) => (
                  <div
                    key={e.id}
                    onClick={() => e.url && navigate(`/building-survey${e.url}/`)}
                    className={`rounded px-2 py-1 text-xs text-white cursor-pointer hover:opacity-90 transition
                      ${mapEventClass(e.className, e.status)}`}
                  >
                    {e.start && (
                      <div className="font-bold text-xs">{getTimeFromISO(e.start)}</div>
                    )}
                    <div className="truncate font-medium">{e.title}</div>
                  </div>
                ))}
                {dayEvents.length > 2 && (
                  <div className="text-xs text-gray-500 px-1">+{dayEvents.length - 2} more</div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}