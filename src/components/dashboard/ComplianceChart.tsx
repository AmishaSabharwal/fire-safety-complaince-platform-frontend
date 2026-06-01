import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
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
  };
}

const COLORS = {
  compliant: "hsl(142, 76%, 36%)",
  non_compliant: "hsl(0, 84%, 60%)",
  requires_inspection: "hsl(45, 93%, 47%)",
  not_inspected: "hsl(220, 9%, 46%)",
  work_in_progress: "hsl(217, 91%, 60%)",
};

const LABELS = {
  compliant: "Compliant",
  non_compliant: "Non-Compliant",
  requires_inspection: "Requires Inspection",
  not_inspected: "Not Inspected",
  work_in_progress: "Work in Progress",
};

export function ComplianceChart({ data }: ComplianceChartProps) {
  const chartData = Object.entries(data)
    .filter(([_, value]) => value > 0)
    .map(([key, value]) => ({
      name: LABELS[key as keyof typeof LABELS],
      value,
      color: COLORS[key as keyof typeof COLORS],
    }));

  const total = Object.values(data).reduce((sum, val) => sum + val, 0);
  const compliantPercentage =
    total > 0 ? Math.round((data.compliant / total) * 100) : 0;

  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Door Compliance Status</CardTitle>
          <CardDescription>No doors registered yet</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[250px] text-muted-foreground">
          Add doors to see compliance breakdown
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Door Compliance Status</CardTitle>
        <CardDescription>
          {compliantPercentage}% compliance rate ({data.compliant} of {total}{" "}
          doors)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              label={({ name, value }) => `${value}`}
              labelLine={false}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [value, name]}
              contentStyle={{
                backgroundColor: "hsl(var(--background))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Legend
              layout="horizontal"
              verticalAlign="bottom"
              align="center"
              wrapperStyle={{ paddingTop: "20px" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
