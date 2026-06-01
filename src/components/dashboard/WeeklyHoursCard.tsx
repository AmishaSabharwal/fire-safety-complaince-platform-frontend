import { useQuery } from "@tanstack/react-query";
import { listTimesheets } from "@/services/timesheets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Clock } from "lucide-react";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { useNavigate } from "react-router-dom";

const TARGET_HOURS = 40;

export function WeeklyHoursCard({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });

  const { data: totalHours = 0 } = useQuery({
    queryKey: ["timesheets", "weekly-hours", userId],
    queryFn: async () => {
      const data = await listTimesheets({
        user_id: userId,
        date__gte: format(weekStart, "yyyy-MM-dd"),
        date__lte: format(weekEnd, "yyyy-MM-dd"),
      });
      return (data || []).reduce((s, e) => s + Number(e.hours), 0);
    },
    enabled: !!userId,
  });

  const pct = Math.min(Math.round((totalHours / TARGET_HOURS) * 100), 100);

  return (
    <Card
      className="cursor-pointer hover:border-primary/50 transition-colors"
      onClick={() => navigate("/timesheets")}
    >
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Hours This Week
        </CardTitle>
        <Clock className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{totalHours.toFixed(1)}h</div>
        <Progress value={pct} className="mt-2 h-2" />
        <p className="text-xs text-muted-foreground mt-1">
          {pct}% of {TARGET_HOURS}h target
        </p>
      </CardContent>
    </Card>
  );
}
