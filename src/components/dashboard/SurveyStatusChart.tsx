import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Cell,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SurveyStatusChartProps {
  data: {
    draft: number;
    in_progress: number;
    completed: number;
    submitted: number;
  };
}

const COLORS = {
  draft: "hsl(220, 9%, 46%)",
  in_progress: "hsl(217, 91%, 60%)",
  submitted: "hsl(45, 93%, 47%)",
  completed: "hsl(142, 76%, 36%)",
};

const LABELS = {
  draft: "Draft",
  in_progress: "In Progress",
  submitted: "Submitted",
  completed: "Completed",
};

export function SurveyStatusChart({ data }: SurveyStatusChartProps) {
  const chartData = [
    { name: LABELS.draft, value: data.draft, color: COLORS.draft },
    {
      name: LABELS.in_progress,
      value: data.in_progress,
      color: COLORS.in_progress,
    },
    { name: LABELS.submitted, value: data.submitted, color: COLORS.submitted },
    { name: LABELS.completed, value: data.completed, color: COLORS.completed },
  ];

  const total = Object.values(data).reduce((sum, val) => sum + val, 0);

  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Survey Progress</CardTitle>
          <CardDescription>No surveys created yet</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[250px] text-muted-foreground">
          Create a building survey to get started
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Survey Progress</CardTitle>
        <CardDescription>{total} total building surveys</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ left: 20, right: 20 }}
          >
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={80} />
            <Tooltip
              formatter={(value: number) => [value, "Surveys"]}
              contentStyle={{
                backgroundColor: "hsl(var(--background))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
