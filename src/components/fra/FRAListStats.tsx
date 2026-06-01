import { Card, CardContent } from "@/components/ui/card";
import { ClipboardList, UserPlus, Clock, CheckCircle } from "lucide-react";

interface FRAListStatsProps {
  total: number;
  assigned: number;
  inProgress: number;
  completed: number;
  onFilterClick: (status: string | null) => void;
  activeFilter: string | null;
}

export const FRAListStats = ({
  total,
  assigned,
  inProgress,
  completed,
  onFilterClick,
  activeFilter,
}: FRAListStatsProps) => {
  const stats = [
    { label: "Total", value: total, icon: ClipboardList, filter: null },
    { label: "Assigned", value: assigned, icon: UserPlus, filter: "assigned" },
    {
      label: "In Progress",
      value: inProgress,
      icon: Clock,
      filter: "in_progress",
    },
    {
      label: "Completed",
      value: completed,
      icon: CheckCircle,
      filter: "completed",
    },
  ];

  return (
    <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
      {stats.map((stat) => (
        <Card
          key={stat.label}
          className={`cursor-pointer transition-colors hover:bg-muted/50 ${
            activeFilter === stat.filter ? "ring-2 ring-primary" : ""
          }`}
          onClick={() =>
            onFilterClick(activeFilter === stat.filter ? null : stat.filter)
          }
        >
          <CardContent className="flex items-center gap-3 p-4">
            <stat.icon className="h-6 w-6 text-muted-foreground shrink-0" />
            <div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
