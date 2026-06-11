import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Label,
} from "recharts";

interface SurveyStatusChartProps {
  data: {
    draft: number;
    in_progress: number;
    completed: number;
    submitted: number;
  };
}

// Upgraded, softer SaaS color palette
const STATUS_CONFIG = [
  { key: "draft", label: "Draft", color: "hsl(220, 14%, 71%)" }, // Muted Grey
  { key: "in_progress", label: "Active", color: "hsl(221, 83%, 53%)" }, // Primary Blue
  { key: "submitted", label: "Submitted", color: "hsl(45, 93%, 47%)" }, // Warning Amber
  { key: "completed", label: "Complete", color: "hsl(142, 71%, 45%)" }, // Success Green
];

export function SurveyStatusChart({ data }: SurveyStatusChartProps) {
  // Map data and filter out zero values so the donut stays clean
  const chartData = STATUS_CONFIG.map((config) => ({
    name: config.label,
    value: data[config.key as keyof typeof data] || 0,
    color: config.color,
  })).filter((item) => item.value > 0);

  // Calculate the total for the center KPI injection
  const total = Object.values(data).reduce((sum, val) => sum + val, 0);

  return (
    // Removed outer borders/background so it sits cleanly in the dashboard wrapper
    <Card className="h-full border-0 shadow-none bg-transparent flex flex-col">
      <CardHeader className="pb-0 px-0 pt-0">
        <CardTitle className="text-sm font-bold text-foreground">
          Survey Progress
        </CardTitle>
        <CardDescription className="text-xs">
          Distribution of {total} building surveys
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 mt-4">
        <div className="h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={75}
                stroke="hsl(var(--background))"
                strokeWidth={3}
                paddingAngle={2}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}

                {/* ── Center KPI Injection ── */}
                <Label
                  value={total}
                  position="center"
                  className="text-3xl font-black fill-foreground"
                />
                <Label
                  value="Total"
                  position="center"
                  dy={20}
                  className="text-[10px] uppercase font-bold fill-muted-foreground"
                />
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid hsl(var(--border))",
                  backgroundColor: "hsl(var(--background))",
                }}
                itemStyle={{ fontSize: "12px", fontWeight: 600 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* ── Custom Contextual Legend ── */}
        <div className="grid grid-cols-2 gap-2 mt-4">
          {chartData.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between bg-secondary/20 rounded-md p-2 border border-border/40"
            >
              <div className="flex items-center gap-2">
                <div
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {item.name}
                </span>
              </div>
              <span className="text-xs font-bold">{item.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
