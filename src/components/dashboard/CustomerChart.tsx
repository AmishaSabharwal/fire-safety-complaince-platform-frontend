import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";

interface CustomerChartProps {
  data: {
    labels: string[];
    customerWeekly: number[];
    assetWeekly: number[];
  } | null;
}

// ─── Dual-Metric Configuration ──────────────────────────────────────────────
const chartConfig = {
  customers: {
    label: "Customer Accounts",
    color: "#2563eb", // Deep SaaS Blue
  },
  assets: {
    label: "Registered Assets",
    color: "#0d9488", // Professional Teal
  },
} satisfies ChartConfig;

export const CustomerChart = ({ data }: CustomerChartProps) => {
  if (!data || !data.labels || !data.customerWeekly || !data.assetWeekly) {
    return (
      <div className="h-[250px] w-full flex items-center justify-center bg-secondary/5 rounded-xl border border-dashed border-border/80 animate-pulse">
        <p className="text-xs text-muted-foreground font-medium tracking-wide">
          Synthesizing high-capacity onboarding vectors...
        </p>
      </div>
    );
  }

  // Calculate the compounding trajectory for BOTH metrics simultaneously
  let dynamicCustomers = 0;
  let dynamicAssets = 0;

  const chartData = data.labels.map((label: string, i: number) => {
    dynamicCustomers += data.customerWeekly[i] ?? 0;
    dynamicAssets += data.assetWeekly[i] ?? 0;

    return {
      name: label,
      customers: dynamicCustomers,
      assets: dynamicAssets,
    };
  });

  return (
    <ChartContainer config={chartConfig} className="h-[250px] w-full pt-3">
      <AreaChart
        data={chartData}
        margin={{ top: 10, right: 10, left: -22, bottom: 0 }}
      >
        <defs>
          {/* Blue Gradient for Customers */}
          <linearGradient id="fillCustomers" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-customers)"
              stopOpacity={0.25}
            />
            <stop
              offset="95%"
              stopColor="var(--color-customers)"
              stopOpacity={0.0}
            />
          </linearGradient>
          {/* Teal Gradient for Assets */}
          <linearGradient id="fillAssets" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-assets)"
              stopOpacity={0.25}
            />
            <stop
              offset="95%"
              stopColor="var(--color-assets)"
              stopOpacity={0.0}
            />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="4 4"
          vertical={false}
          stroke="hsl(var(--border))"
          strokeOpacity={0.6}
        />

        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{
            fill: "hsl(var(--muted-foreground))",
            fontSize: 11,
            fontWeight: 500,
          }}
          dy={10}
        />

        <YAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tickCount={5}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          dx={-4}
        />

        {/* Multi-line tooltip display */}
        <ChartTooltip
          cursor={{
            stroke: "hsl(var(--foreground)/0.2)",
            strokeWidth: 1,
            strokeDasharray: "4 4",
          }}
          content={<ChartTooltipContent indicator="dot" />}
        />

        <ChartLegend content={<ChartLegendContent />} className="mt-4" />

        {/* Layer 1: Assets (Teal) */}
        <Area
          type="monotone"
          dataKey="assets"
          stroke="var(--color-assets)"
          strokeWidth={2.5}
          fill="url(#fillAssets)"
          activeDot={{ r: 5, stroke: "hsl(var(--background))", strokeWidth: 2 }}
        />

        {/* Layer 2: Customers (Blue) */}
        <Area
          type="monotone"
          dataKey="customers"
          stroke="var(--color-customers)"
          strokeWidth={2.5}
          fill="url(#fillCustomers)"
          activeDot={{ r: 5, stroke: "hsl(var(--background))", strokeWidth: 2 }}
        />
      </AreaChart>
    </ChartContainer>
  );
};
