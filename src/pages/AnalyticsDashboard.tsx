import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAnalytics } from "@/services/reports";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  TrendingUp,
  ClipboardCheck,
  AlertTriangle,
  Wrench,
  BarChart3,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart,
} from "recharts";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--destructive))",
  "hsl(var(--chart-3, 45 93% 47%))",
  "hsl(var(--chart-4, 200 95% 47%))",
  "hsl(var(--chart-5, 280 65% 60%))",
  "hsl(var(--muted-foreground))",
];

export default function AnalyticsDashboard() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      return await getAnalytics();
    },
  });

  // Extract data from the analytics response, with safe defaults
  const surveysByMonth = analytics?.surveys_by_month || [];
  const surveyStatusData = useMemo(() => {
    const raw = analytics?.survey_status_distribution || {};
    return Object.entries(raw).map(([name, value]) => ({
      name: (name as string).replace(/_/g, " "),
      value: value as number,
    }));
  }, [analytics]);

  const defectSeverityData = useMemo(() => {
    const raw = analytics?.defect_severity_distribution || {};
    const fills: Record<string, string> = {
      critical: "hsl(var(--destructive))",
      major: "hsl(var(--chart-3, 45 93% 47%))",
      minor: "hsl(var(--chart-4, 200 95% 47%))",
    };
    return Object.entries(raw)
      .map(([name, value]) => ({
        name:
          (name as string).charAt(0).toUpperCase() + (name as string).slice(1),
        value: value as number,
        fill: fills[(name as string).toLowerCase()] || "hsl(var(--primary))",
      }))
      .filter((d) => d.value > 0);
  }, [analytics]);

  const defectTrends = analytics?.defect_trends || [];
  const topComponents = analytics?.top_defect_components || [];
  const surveyorPerformance = analytics?.surveyor_performance || [];

  const woStats = useMemo(() => {
    const raw = analytics?.work_order_stats || {};
    return {
      total: raw.total || 0,
      completed: raw.completed || 0,
      avgCost: raw.avg_cost || 0,
      totalEstimated: raw.total_estimated || 0,
      totalActual: raw.total_actual || 0,
    };
  }, [analytics]);

  const woStatusData = useMemo(() => {
    const raw = analytics?.work_order_status_distribution || {};
    return Object.entries(raw).map(([name, value]) => ({
      name: (name as string).replace(/_/g, " "),
      value: value as number,
    }));
  }, [analytics]);

  const totalSurveys = analytics?.total_surveys || 0;
  const totalDefects = analytics?.total_defects || 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">
            Survey productivity, defect trends, and operational metrics
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Summary Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <ClipboardCheck className="h-3.5 w-3.5" /> Total Surveys
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{totalSurveys}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" /> Total Defects
                    Found
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{totalDefects}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5" /> Work Orders
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{woStats.total}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {woStats.completed} completed
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5" /> Avg Remediation Cost
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    £{woStats.avgCost.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    £{woStats.totalActual.toLocaleString()} actual / £
                    {woStats.totalEstimated.toLocaleString()} estimated
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 1: Survey Productivity + Status */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Survey Productivity
                  </CardTitle>
                  <CardDescription>
                    Surveys completed per month (last 12 months)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {surveysByMonth.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={surveysByMonth}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-muted"
                        />
                        <XAxis
                          dataKey="month"
                          className="text-xs"
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 8,
                            border: "1px solid hsl(var(--border))",
                            background: "hsl(var(--popover))",
                            color: "hsl(var(--popover-foreground))",
                          }}
                        />
                        <Bar
                          dataKey="count"
                          fill="hsl(var(--primary))"
                          radius={[4, 4, 0, 0]}
                          name="Surveys"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No survey data yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Survey Status Distribution
                  </CardTitle>
                  <CardDescription>
                    Current status of all surveys
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {surveyStatusData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie
                          data={surveyStatusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={90}
                          dataKey="value"
                          nameKey="name"
                          label={({ name, value }) => `${name} (${value})`}
                          labelLine={false}
                        >
                          {surveyStatusData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No survey data yet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 2: Defect Trends + Severity */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">Defect Trends</CardTitle>
                  <CardDescription>
                    Defects found per month by severity (last 12 months)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {defectTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={defectTrends}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-muted"
                        />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 8,
                            border: "1px solid hsl(var(--border))",
                            background: "hsl(var(--popover))",
                            color: "hsl(var(--popover-foreground))",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="critical"
                          stackId="1"
                          fill="hsl(var(--destructive))"
                          stroke="hsl(var(--destructive))"
                          name="Critical"
                        />
                        <Area
                          type="monotone"
                          dataKey="major"
                          stackId="1"
                          fill="hsl(var(--chart-3, 45 93% 47%))"
                          stroke="hsl(var(--chart-3, 45 93% 47%))"
                          name="Major"
                        />
                        <Area
                          type="monotone"
                          dataKey="minor"
                          stackId="1"
                          fill="hsl(var(--chart-4, 200 95% 47%))"
                          stroke="hsl(var(--chart-4, 200 95% 47%))"
                          name="Minor"
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No defect data yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Defect Severity</CardTitle>
                  <CardDescription>
                    Distribution across all surveys
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {defectSeverityData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={defectSeverityData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={80}
                          dataKey="value"
                          nameKey="name"
                          label={({ name, value }) => `${value}`}
                        >
                          {defectSeverityData.map((entry, i) => (
                            <Cell key={i} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No defect data yet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 3: Top Components + Surveyor Performance + WO Status */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Top Defect Components
                  </CardTitle>
                  <CardDescription>
                    Most commonly flagged components
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {topComponents.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={topComponents} layout="vertical">
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-muted"
                        />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={100}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 8,
                            border: "1px solid hsl(var(--border))",
                            background: "hsl(var(--popover))",
                            color: "hsl(var(--popover-foreground))",
                          }}
                        />
                        <Bar
                          dataKey="count"
                          fill="hsl(var(--primary))"
                          radius={[0, 4, 4, 0]}
                          name="Defects"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No defect data yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Surveyor Performance
                  </CardTitle>
                  <CardDescription>
                    Surveys completed per surveyor
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {surveyorPerformance.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={surveyorPerformance} layout="vertical">
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-muted"
                        />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={100}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 8,
                            border: "1px solid hsl(var(--border))",
                            background: "hsl(var(--popover))",
                            color: "hsl(var(--popover-foreground))",
                          }}
                        />
                        <Bar
                          dataKey="count"
                          fill="hsl(var(--chart-4, 200 95% 47%))"
                          radius={[0, 4, 4, 0]}
                          name="Surveys"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No surveyor data yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Work Order Status</CardTitle>
                  <CardDescription>
                    Current work order distribution
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {woStatusData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie
                          data={woStatusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={80}
                          dataKey="value"
                          nameKey="name"
                          label={({ name, value }) => `${value}`}
                        >
                          {woStatusData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-12">
                      No work order data yet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
