import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FinanceKPIResponse } from "@/services/dashboard";

interface FinanceChartsProps {
  data: FinanceKPIResponse | undefined;
  isLoading: boolean;
}

const STATUS_COLORS = {
  draft: "hsl(45, 93%, 47%)", // Amber
  sent: "hsl(217, 91%, 60%)", // Blue
  accepted: "hsl(142, 76%, 36%)", // Green
  rejected: "hsl(0, 84%, 60%)", // Red
  expired: "hsl(220, 9%, 46%)", // Gray
};

const STATUS_LABELS = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  expired: "Expired",
};

export const FinanceCharts = ({ data, isLoading }: FinanceChartsProps) => {
  if (isLoading || !data) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="animate-pulse">
          <CardHeader className="space-y-2">
            <div className="h-5 bg-muted rounded w-1/3" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            <div className="text-xs text-muted-foreground">
              Loading financial insights...
            </div>
          </CardContent>
        </Card>
        <Card className="animate-pulse">
          <CardHeader className="space-y-2">
            <div className="h-5 bg-muted rounded w-1/3" />
            <div className="h-4 bg-muted rounded w-1/2" />
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            <div className="text-xs text-muted-foreground">
              Loading pipeline insights...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Monthly revenue trend data
  const revenueData = data.monthly_trends.map((item) => ({
    name: `${item.month} ${item.year.toString().slice(-2)}`,
    revenue: item.revenue,
  }));

  // Quotation status distribution data
  const quotationCounts = data.quotations;
  const statusData = [
    {
      name: STATUS_LABELS.draft,
      value: quotationCounts.draft_count,
      color: STATUS_COLORS.draft,
    },
    {
      name: STATUS_LABELS.sent,
      value: quotationCounts.sent_count,
      color: STATUS_COLORS.sent,
    },
    {
      name: STATUS_LABELS.accepted,
      value: quotationCounts.accepted_count,
      color: STATUS_COLORS.accepted,
    },
    {
      name: STATUS_LABELS.rejected,
      value: quotationCounts.rejected_count,
      color: STATUS_COLORS.rejected,
    },
    {
      name: STATUS_LABELS.expired,
      value: quotationCounts.expired_count,
      color: STATUS_COLORS.expired,
    },
  ].filter((item) => item.value > 0);

  const totalQuotations = statusData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* 1. Monthly Revenue Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold text-foreground">
            Monthly Realized Revenue
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Revenue from accepted quotations over the last 6 months
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="hsl(142, 76%, 36%)"
                      stopOpacity={0.2}
                    />
                    <stop
                      offset="95%"
                      stopColor="hsl(142, 76%, 36%)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="hsl(var(--border))"
                  strokeOpacity={0.5}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "hsl(var(--muted-foreground))",
                    fontSize: 10,
                    fontWeight: 500,
                  }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) =>
                    `£${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                  }
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                />
                <RechartsTooltip
                  cursor={{
                    stroke: "hsl(var(--foreground)/0.1)",
                    strokeWidth: 1,
                  }}
                  formatter={(value: number) => [
                    `£${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    "Revenue",
                  ]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="hsl(142, 76%, 36%)"
                  strokeWidth={2.5}
                  fill="url(#revenueGrad)"
                  activeDot={{
                    r: 5,
                    stroke: "hsl(var(--background))",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 2. Quotation Status Distribution Donut Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold text-foreground">
            Quotation Pipeline Breakdown
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Distribution of {totalQuotations} total quotation records by
            lifecycle status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] w-full">
            {totalQuotations === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No quotations recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, value }) => `${value}`}
                    labelLine={false}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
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
                    wrapperStyle={{ paddingTop: "15px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
