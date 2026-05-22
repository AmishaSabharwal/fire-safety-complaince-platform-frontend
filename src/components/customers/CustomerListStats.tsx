import { Card, CardContent } from "@/components/ui/card";
import { Users, CheckCircle, Clock, XCircle } from "lucide-react";

interface CustomerListStatsProps {
  total: number;
  active: number;
  pending: number;
  inactive: number;
  onFilterClick: (status: string | null) => void;
  activeFilter: string | null;
}

export const CustomerListStats = ({
  total,
  active,
  pending,
  inactive,
  onFilterClick,
  activeFilter,
}: CustomerListStatsProps) => {
  const stats = [
    { label: "Total", value: total, icon: Users, filter: null },
    { label: "Active", value: active, icon: CheckCircle, filter: "active" },
    { label: "Pending", value: pending, icon: Clock, filter: "pending" },
    { label: "Inactive", value: inactive, icon: XCircle, filter: "inactive" },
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
