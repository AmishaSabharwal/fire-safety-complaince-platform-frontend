import { useState, useEffect } from "react";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { getSurveyProductivity } from "@/services/dashboard";

// ─── Professional Premium Color Configuration ────────────────────────────────
const chartConfig = {
  productivity: {
    label: "Floors Surveyed",
    color: "#6366f1", // Vibrant Professional Indigo
  },
} satisfies ChartConfig;

export const InspectionChart = () => {
  const [data, setData] = useState<any[]>([]);
  const [average, setAverage] = useState<number>(0);

  useEffect(() => {
    getSurveyProductivity()
      .then((res) => {
        const groupedData: Record<string, number> = {};
        const order: string[] = [];

        res.records.forEach((record) => {
          const formattedDate = format(parseISO(record.survey_date), "MMM dd");
          if (!groupedData[formattedDate]) {
            groupedData[formattedDate] = 0;
            order.push(formattedDate);
          }
          groupedData[formattedDate] += record.floors_surveyed;
        });

        const chartData = order.map((date) => ({
          date,
          floors: groupedData[date],
        }));

        setData(chartData);
        setAverage(res.average_floors_per_inspector_per_day);
      })
      .catch(console.error);
  }, []);

  return (
    <Card className="h-full border-0 shadow-none bg-transparent">
      {/* Hero KPI Header */}
      <CardHeader className="pb-2 px-0 pt-0">
        <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Survey Productivity
        </CardTitle>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-4xl font-extrabold tracking-tight text-foreground">
            {average}
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            floors / day
          </span>
        </div>
      </CardHeader>

      {/* Smooth Gradient Chart */}
      <CardContent className="p-0 mt-4">
        <ChartContainer config={chartConfig} className="h-[220px] w-full">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 0, left: -25, bottom: 0 }}
          >
            <defs>
              <linearGradient
                id="productivityGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="var(--color-productivity)"
                  stopOpacity={0.25}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-productivity)"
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
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              dy={10}
              minTickGap={30}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              dx={-10}
            />

            {/* Shadcn Premium Tooltip */}
            <ChartTooltip
              cursor={{
                stroke: "var(--color-productivity)",
                strokeWidth: 1,
                strokeDasharray: "4 4",
                opacity: 0.5,
              }}
              content={<ChartTooltipContent indicator="dot" />}
            />

            <Area
              type="monotone"
              dataKey="floors"
              stroke="var(--color-productivity)"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#productivityGradient)"
              activeDot={{
                r: 6,
                fill: "var(--color-productivity)",
                stroke: "hsl(var(--background))",
                strokeWidth: 2,
              }}
              dot={false}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
};
