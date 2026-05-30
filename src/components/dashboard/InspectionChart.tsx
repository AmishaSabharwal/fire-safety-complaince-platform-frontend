import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

// ─── Update this import with your actual API service if needed ───
// import { getSurveyProductivityData } from "@/services/dashboard";

export const InspectionChart = () => {
  const [data, setData] = useState<any[]>([]);
  const [average, setAverage] = useState<number>(1.28);

  useEffect(() => {
    // ─── Plug your existing data fetching logic in here ───
    // Example:
    // getSurveyProductivityData().then((res) => {
    //   setData(res.chart_data);
    //   setAverage(res.average_floors_per_inspector_per_day);
    // }).catch(console.error);
    
    // Fallback dummy data for visual testing
    setData([
      { date: "Apr 10", floors: 2.0 },
      { date: "Apr 15", floors: 1.0 },
      { date: "Apr 20", floors: 1.0 },
      { date: "Apr 26", floors: 3.0 },
      { date: "Apr 30", floors: 2.0 },
      { date: "May 01", floors: 3.0 },
      { date: "May 05", floors: 1.0 },
      { date: "May 10", floors: 2.0 },
      { date: "May 15", floors: 1.0 },
      { date: "May 20", floors: 2.0 },
      { date: "May 25", floors: 1.0 },
      { date: "May 30", floors: 1.0 },
    ]);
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
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="productivityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
              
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
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '8px', 
                  border: '1px solid hsl(var(--border))', 
                  backgroundColor: 'hsl(var(--background))' 
                }}
              />
              <Area 
                type="monotone" 
                dataKey="floors" 
                stroke="hsl(var(--primary))" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#productivityGradient)" 
                activeDot={{ r: 6, fill: "hsl(var(--primary))", stroke: "hsl(var(--background))", strokeWidth: 2 }}
                dot={false} 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};