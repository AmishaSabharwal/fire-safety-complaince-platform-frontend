import { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: number | string;
  description: string;
  icon: LucideIcon;
  iconClassName?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
  trend,
}: StatsCardProps) {
  return (
    <Card className="group relative overflow-hidden border border-border/50 bg-card shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-black/8 hover:border-border cursor-default">
      {/* Subtle gradient wash on hover */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.03] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
          {title}
        </CardTitle>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/30 transition-all duration-300 group-hover:bg-primary/10 group-hover:ring-1 group-hover:ring-primary/20">
          <Icon
            className={cn(
              "h-4 w-4 text-muted-foreground transition-colors duration-300 group-hover:text-primary",
              iconClassName,
            )}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold transition-colors duration-300 group-hover:text-primary">
          {value}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {description}
          {trend && (
            <span
              className={cn(
                "ml-1 font-medium",
                trend.isPositive ? "text-green-600" : "text-red-600",
              )}
            >
              {trend.isPositive ? "+" : "-"}
              {trend.value}%
            </span>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
