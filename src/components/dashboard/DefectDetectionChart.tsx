import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Label } from "recharts";

interface DefectProps {
  data: { closed: number; in_progress: number; pending: number };
}

export function DefectDetectionChart({ data }: DefectProps) {
  const total = data.closed + data.in_progress + data.pending;
  const accuracy = total > 0 ? Math.round((data.closed / total) * 100) : 0;

  const chartData = [
    { name: "Resolved", value: data.closed, color: "hsl(142, 71%, 45%)" }, // Green
    {
      name: "In Progress",
      value: data.in_progress,
      color: "hsl(45, 93%, 47%)",
    }, // Amber
    { name: "Pending", value: data.pending, color: "hsl(0, 84%, 60%)" }, // Red
  ];

  return (
    <Card className="h-full border-0 shadow-none bg-transparent flex flex-col">
      <CardHeader className="pb-0 px-0 pt-0">
        <CardTitle className="text-sm font-bold text-foreground">
          Defect Detection Accuracy
        </CardTitle>
        <CardDescription className="text-xs">
          Resolution rate across {total} total anomalies
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 mt-6 justify-between">
        {/* Radial Gauge */}
        <div className="h-[120px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="100%" // Anchor to the bottom
                startAngle={180} // Create the half-circle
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

        {/* Semantic Legend */}
        <div className="grid grid-cols-3 gap-2 mt-6">
          {chartData.map((item) => (
            <div
              key={item.name}
              className="flex flex-col items-center p-2 rounded-lg bg-secondary/20 border border-border/40"
            >
              <span className="text-lg font-bold" style={{ color: item.color }}>
                {item.value}
              </span>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mt-0.5">
                {item.name}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
