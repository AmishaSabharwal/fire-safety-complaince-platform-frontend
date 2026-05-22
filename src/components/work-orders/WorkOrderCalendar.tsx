import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import { useNavigate } from "react-router-dom";

type WorkOrder = {
  id: string;
  status: string;
  created_at: string;
  due_date: string | null;
  asset_reference: string;
  description: string | null;
};

const STATUS_COLORS: Record<string, string> = {
  created: "bg-muted-foreground",
  in_progress: "bg-primary",
  completed: "bg-chart-2",
  verified: "bg-chart-1",
};

export function WorkOrderCalendar({ workOrders }: { workOrders: WorkOrder[] }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const navigate = useNavigate();

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const ordersByDay = useMemo(() => {
    const map: Record<string, WorkOrder[]> = {};
    workOrders.forEach((wo) => {
      // Use due_date if available, otherwise fall back to created_at
      const dateStr = wo.due_date || wo.created_at;
      const key = format(new Date(dateStr), "yyyy-MM-dd");
      if (!map[key]) map[key] = [];
      map[key].push(wo);
    });
    return map;
  }, [workOrders]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h3 className="font-semibold">{format(currentMonth, "MMMM yyyy")}</h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-px bg-border rounded-md overflow-hidden">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div
            key={d}
            className="bg-muted p-2 text-center text-xs font-medium text-muted-foreground"
          >
            {d}
          </div>
        ))}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const orders = ordersByDay[key] || [];
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={key}
              className={`bg-card p-1.5 min-h-[80px] ${!isCurrentMonth ? "opacity-40" : ""} ${isToday ? "ring-1 ring-primary ring-inset" : ""}`}
            >
              <div className="text-xs text-muted-foreground mb-1">
                {format(day, "d")}
              </div>
              <div className="space-y-0.5">
                {orders.slice(0, 3).map((wo) => (
                  <button
                    key={wo.id}
                    onClick={() => navigate(`/work-orders/${wo.id}`)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center gap-1">
                      <div
                        className={`h-2 w-2 rounded-full flex-shrink-0 ${STATUS_COLORS[wo.status] || "bg-muted-foreground"}`}
                      />
                      <span className="text-[10px] truncate">
                        {wo.asset_reference}
                      </span>
                    </div>
                  </button>
                ))}
                {orders.length > 3 && (
                  <span className="text-[10px] text-muted-foreground">
                    +{orders.length - 3} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <div key={status} className="flex items-center gap-1">
            <div className={`h-2 w-2 rounded-full ${color}`} />
            <span className="capitalize">{status.replace("_", " ")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
