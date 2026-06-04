import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Label,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ComplianceChartProps {
  data: {
    compliant: number;
    non_compliant: number;
    requires_inspection: number;
    not_inspected: number;
    work_in_progress: number;
    total?: number;
    compliance_rate?: number;
  };
}

// Upgraded, softer SaaS color palette
const STATUS_CONFIG = [
  { key: "compliant", label: "Compliant", color: "hsl(142, 71%, 45%)" }, // Success Green
  {
    key: "work_in_progress",
    label: "In Progress",
    color: "hsl(221, 83%, 53%)",
  }, // Primary Blue
  {
    key: "requires_inspection",
    label: "Requires Inspection",
    color: "hsl(45, 93%, 47%)",
  }, // Warning Amber
  { key: "not_inspected", label: "Not Inspected", color: "hsl(220, 14%, 71%)" }, // Muted Grey
  { key: "non_compliant", label: "Non-Compliant", color: "hsl(0, 84%, 60%)" }, // Destructive Red
];

export function ComplianceChart({ data }: ComplianceChartProps) {
  // Explicitly map only the valid statuses (filtering out total and compliance_rate)
  const chartData = STATUS_CONFIG.map((config) => ({
    name: config.label,
    value: data[config.key as keyof typeof data] || 0,
    color: config.color,
  })).filter((item) => item.value > 0);

  const total =
    data.total ??
    data.compliant +
      data.non_compliant +
      data.requires_inspection +
      data.not_inspected +
      data.work_in_progress;

  const compliantPercentage =
    data.compliance_rate ??
    (total > 0 ? Math.round((data.compliant / total) * 100) : 0);

  if (total === 0) {
    return (
      <Card className="h-full border-0 shadow-none bg-transparent flex flex-col">
        <CardHeader className="pb-0 px-0 pt-0">
          <CardTitle className="text-sm font-bold text-foreground">
            Door Compliance Status
          </CardTitle>
          <CardDescription className="text-xs">
            No doors registered yet
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center text-muted-foreground mt-4">
          Add doors to see compliance breakdown
        </CardContent>
      </Card>
    );
  }

  return (
    // Match the borderless wrapper style of the SurveyStatusChart
    <Card className="h-full border-0 shadow-none bg-transparent flex flex-col">
      <CardHeader className="pb-0 px-0 pt-0">
        <CardTitle className="text-sm font-bold text-foreground">
          Door Compliance Status
        </CardTitle>
        <CardDescription className="text-xs">
          {compliantPercentage}% compliance rate ({data.compliant} of {total}{" "}
          doors)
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

                {/* Center KPI Injection */}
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

        {/* Custom Contextual Legend */}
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
