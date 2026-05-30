import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface CustomerChartProps {
  data: {
    labels: string[];
    weekly: number[];
  } | null;
}

// ─── Utility: Compact Large Scale Number Formatting (e.g., 1500 -> 1.5k) ────
const formatAxisNumber = (num: number) => {
  if (num >= 1000) return `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return num.toString();
};

// ─── High-Fidelity Interactive Tooltip ───────────────────────────────────────
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const { name, weeklyIncrement, cumulativeTotal } = payload[0].payload;
    return (
      <div className="rounded-xl border border-border/60 bg-background/95 p-3.5 shadow-xl backdrop-blur-md min-w-[180px]">
        <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground/80">
          {name} Performance
        </p>
        <div className="mt-2 space-y-1.5">
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-muted-foreground">Weekly Batched:</span>
            <span className="font-semibold text-foreground">+{formatAxisNumber(weeklyIncrement)}</span>
          </div>
          <div className="flex justify-between gap-4 text-xs border-t border-border/40 pt-1.5">
            <span className="text-muted-foreground font-medium">Total Platform Size:</span>
            <span className="font-bold text-primary">{formatAxisNumber(cumulativeTotal)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const CustomerChart = ({ data }: CustomerChartProps) => {
  if (!data || !data.labels || !data.weekly) {
    return (
      <div className="h-[250px] w-full flex items-center justify-center bg-secondary/5 rounded-xl border border-dashed border-border/80 animate-pulse">
        <p className="text-xs text-muted-foreground font-medium tracking-wide">
          Synthesizing high-capacity onboarding vectors...
        </p>
      </div>
    );
  }

  // UX FIX: Convert absolute weekly snapshot values into a compounding trajectory stream
  let dynamicRunningSum = 0;
  const chartData = data.labels.map((label: string, i: number) => {
    const weeklyCount = data.weekly[i] ?? 0;
    dynamicRunningSum += weeklyCount;
    return {
      name: label,
      weeklyIncrement: weeklyCount,
      cumulativeTotal: dynamicRunningSum, // This value scales beautifully up into the 1,000s
    };
  });

  const peakCeiling = Math.max(...chartData.map(d => d.cumulativeTotal), 1);

  return (
    <div className="h-[250px] w-full pt-3">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart 
          data={chartData} 
          margin={{ top: 10, right: 10, left: -22, bottom: 0 }}
        >
          <defs>
            {/* Ambient visual gradient layer */}
            <linearGradient id="scaleCapacityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.16} />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.00} />
            </linearGradient>
          </defs>

          {/* Clean background horizontal grid tracks */}
          <CartesianGrid 
            strokeDasharray="4 4" 
            vertical={false} 
            stroke="hsl(var(--border))" 
            className="opacity-40"
          />

          <XAxis 
            dataKey="name" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11, fontWeight: 500 }}
            dy={8}
          />

          <YAxis 
            allowDecimals={false}
            axisLine={false} 
            tickLine={false}
            tickFormatter={formatAxisNumber} // DYNAMIC SCALING: Safely handles thousands cleanly (1k, 2k)
            tickCount={4}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
            dx={-4}
          />

          <Tooltip 
            content={<CustomTooltip />} 
            cursor={{ stroke: "hsl(var(--primary) / 0.15)", strokeWidth: 1.5, strokeDasharray: "4 4" }} 
          />

          <Area 
            type="monotone" // Creates the fluid continuous trajectory line
            dataKey="cumulativeTotal" 
            stroke="hsl(var(--primary))" 
            strokeWidth={2.5} 
            activeDot={{ r: 5, stroke: "hsl(var(--background))", strokeWidth: 2, fill: "hsl(var(--primary))" }}
            fillOpacity={1} 
            fill="url(#scaleCapacityGradient)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};