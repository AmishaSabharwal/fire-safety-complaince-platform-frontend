import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Label } from "recharts";
import { COLORS } from "@/services/dashboard";

export const JobCompletionChart = ({ data }: any) => {
  // Calculate total volume across the entire operational pipeline
  const total = data.completed + data.in_progress + data.pending + data.draft;

  // Calculate completion percentage to drive the center metric display
  const accuracy = total > 0 ? Math.round((data.completed / total) * 100) : 0;

  // Map data and assign fallback colors if the dashboard service colors are undefined
  const chartData = [
    {
      name: "Completed",
      value: data.completed,
      color: COLORS?.green || "hsl(142, 71%, 45%)",
    },
    {
      name: "In Progress",
      value: data.in_progress,
      color: COLORS?.blue || "hsl(221, 83%, 53%)",
    },
    {
      name: "Pending",
      value: data.pending,
      color: COLORS?.amber || "hsl(45, 93%, 47%)",
    },
    {
      name: "Draft",
      value: data.draft,
      color: COLORS?.gray || "hsl(220, 14%, 71%)",
    },
  ];

  return (
    <Card className="h-full border-0 shadow-none bg-transparent flex flex-col">
      <CardHeader className="pb-0 px-0 pt-0">
        <CardTitle className="text-sm font-bold text-foreground">
          Job Completion Accuracy
        </CardTitle>
        <CardDescription className="text-xs">
          Execution trajectory across {total} work orders
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 mt-6 justify-between">
        {/* ─── Radial Gauge Layout Container ─── */}
        <div className="h-[120px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="100%" // Anchors the half-circle directly to the bottom line
                startAngle={180}
                endAngle={0}
                innerRadius={70}
                outerRadius={90}
                stroke="hsl(var(--background))"
                strokeWidth={4}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}

                {/* Center Percentage Display */}
                <Label
                  value={`${accuracy}%`}
                  position="centerBottom"
                  dy={-15}
                  className="text-4xl font-black fill-foreground"
                />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* ─── High-Density Segmented Grid Legend ─── */}
        <div className="grid grid-cols-4 gap-2 mt-6">
          {chartData.map((item) => (
            <div
              key={item.name}
              className="flex flex-col items-center p-2 rounded-lg bg-secondary/20 border border-border/40"
            >
              <span className="text-sm font-bold" style={{ color: item.color }}>
                {item.value}
              </span>
              <span className="text-[9px] uppercase font-semibold text-muted-foreground tracking-wider mt-0.5 text-center leading-tight">
                {item.name}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
