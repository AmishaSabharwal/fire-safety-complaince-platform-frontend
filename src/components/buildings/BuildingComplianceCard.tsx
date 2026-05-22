import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getBuildingCompliance } from "@/services/buildings";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface BuildingComplianceCardProps {
  buildingId: string;
}

const STATUS_COLORS: Record<string, string> = {
  compliant: "hsl(var(--primary))",
  non_compliant: "hsl(0 84% 60%)",
  requires_inspection: "hsl(45 93% 47%)",
  not_inspected: "hsl(var(--muted-foreground))",
  work_in_progress: "hsl(200 95% 50%)",
};

const STATUS_LABELS: Record<string, string> = {
  compliant: "Compliant",
  non_compliant: "Non-Compliant",
  requires_inspection: "Requires Inspection",
  not_inspected: "Not Inspected",
  work_in_progress: "Work in Progress",
};

export const BuildingComplianceCard = ({
  buildingId,
}: BuildingComplianceCardProps) => {
  const { data: chartData } = useQuery({
    queryKey: ["building-compliance", buildingId],
    queryFn: async () => {
      const complianceData = await getBuildingCompliance(buildingId);
      if (!complianceData) return [];

      // Shape 1: API returns an array of per-floor objects
      //   [{ floor_id, compliant_count, non_compliant_count, overdue_count, ... }, ...]
      if (Array.isArray(complianceData)) {
        const totals: Record<string, number> = {
          compliant: 0,
          non_compliant: 0,
          requires_inspection: 0,
          work_in_progress: 0,
          not_inspected: 0,
        };
        for (const floor of complianceData) {
          totals.compliant += Number(floor.compliant_count ?? 0);
          totals.non_compliant += Number(floor.non_compliant_count ?? 0);
          totals.requires_inspection += Number(floor.overdue_count ?? 0);
          totals.not_inspected += Number(
            floor.total_assets
              ? Math.max(
                  0,
                  Number(floor.total_assets) -
                    Number(floor.compliant_count ?? 0) -
                    Number(floor.non_compliant_count ?? 0) -
                    Number(floor.overdue_count ?? 0) -
                    Number(floor.gap_violation_count ?? 0),
                )
              : 0,
          );
        }
        return Object.entries(totals)
          .filter(([, v]) => v > 0)
          .map(([status, count]) => ({
            name: STATUS_LABELS[status] || status,
            value: count,
            color: STATUS_COLORS[status] || "hsl(var(--muted))",
          }));
      }

      // Shape 2: { status_counts: { compliant: N, ... } }
      // Shape 3: direct { compliant: N, non_compliant: N, ... }
      const counts: Record<string, number> =
        complianceData.status_counts ||
        (typeof complianceData === "object" ? complianceData : {});

      return Object.entries(counts)
        .filter(([, v]) => typeof v === "number" && v > 0)
        .map(([status, count]) => ({
          name: STATUS_LABELS[status] || status,
          value: count as number,
          color: STATUS_COLORS[status] || "hsl(var(--muted))",
        }));
    },
  });

  if (!chartData || chartData.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Compliance Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No assets registered yet
          </p>
        </CardContent>
      </Card>
    );
  }

  const total = chartData.reduce((sum, d) => sum + d.value, 0);
  const compliant = chartData.find((d) => d.name === "Compliant")?.value || 0;
  const rate = total > 0 ? Math.round((compliant / total) * 100) : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          Compliance Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:text-left">
          <div className="h-28 w-28 sm:h-32 sm:w-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={25}
                  outerRadius={50}
                  paddingAngle={2}
                >
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-full flex-1 space-y-1">
            <p className="text-2xl font-bold">{rate}%</p>
            <p className="text-xs text-muted-foreground">Compliance Rate</p>
            <div className="mx-auto mt-2 w-full max-w-xs space-y-1 sm:mx-0 sm:max-w-none">
              {chartData.map((d) => (
                <div
                  key={d.name}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-medium">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
