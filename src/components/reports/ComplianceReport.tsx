import { useEffect, useState } from "react";
import { getComplianceReport } from "@/services/reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, ShieldCheck, AlertTriangle, Eye } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { format } from "date-fns";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const statusColors: Record<string, string> = {
  compliant: "default",
  non_compliant: "destructive",
  requires_inspection: "secondary",
  not_inspected: "secondary",
  work_in_progress: "default",
};

const DONUT_COLORS: Record<string, string> = {
  compliant: "hsl(var(--chart-3))",
  non_compliant: "hsl(var(--destructive))",
  requires_inspection: "hsl(var(--chart-4))",
  not_inspected: "hsl(var(--muted-foreground))",
  work_in_progress: "hsl(var(--chart-2))",
};

export function ComplianceReport() {
  const [assets, setAssets] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await getComplianceReport();
        setAssets(data);
      } catch {
        setAssets(null);
      }
      setLoading(false);
    }
    load();
  }, []);

  // Use the aggregated data from backend
  const total = assets?.overall_compliance?.total_assets || 0;
  const compliant = assets?.overall_compliance?.compliant_count || 0;
  const pct = assets?.overall_compliance?.compliance_rate || 0;
  const nonCompliant = total - compliant;
  const overdue = assets?.overdue_inspections || 0;

  // Convert by_building to asset-like records for table display
  const buildingAssets =
    (assets?.by_building || []).map((building: any) => ({
      id: building.floor__building__id,
      asset_reference: building.floor__building__name,
      asset_type: "Building",
      compliance_status:
        building.compliant > 0
          ? "compliant"
          : building.non_compliant > 0
            ? "non_compliant"
            : "requires_inspection",
      last_service_date: null,

      next_inspection_due: null,
      floors: {
        buildings: {
          name: building.floor__building__name,
        },
      },
      total_assets: building.total_assets,
      compliant_count: building.compliant,
    })) || [];

  const byStatus = buildingAssets.reduce(
    (acc, a) => {
      acc[a.compliance_status] = (acc[a.compliance_status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const donutData = Object.entries(byStatus).map(([status, count]) => ({
    name: status.replace(/_/g, " "),
    value: count,
    key: status,
  }));

  const handleExport = () => {
    exportToCsv(
      "compliance-report",
      buildingAssets.map((a) => ({
        asset: a.asset_reference,
        type: a.asset_type,
        building: a.floors?.buildings?.name || "—",
        status: a.compliance_status,
        last_inspection: a.last_service_date || "—",
        next_due: a.next_inspection_due || "—",
      })),
      [
        { key: "asset", label: "Asset" },
        { key: "type", label: "Type" },
        { key: "building", label: "Building" },
        { key: "status", label: "Status" },
        { key: "last_inspection", label: "Last Inspection" },
        { key: "next_due", label: "Next Due" },
      ],
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Compliance Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold">{pct}%</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Non-Compliant
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">{nonCompliant}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <span className="text-2xl font-bold">{overdue}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Assets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{total}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {donutData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Compliance Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {donutData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={DONUT_COLORS[entry.key] || "hsl(var(--primary))"}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4 mr-1" />
          Export CSV
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Asset</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Inspection</TableHead>
              <TableHead>Next Due</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-8 text-muted-foreground"
                >
                  Loading...
                </TableCell>
              </TableRow>
            ) : buildingAssets.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-8 text-muted-foreground"
                >
                  No assets found
                </TableCell>
              </TableRow>
            ) : (
              buildingAssets.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">
                    {a.asset_reference}
                  </TableCell>
                  <TableCell>{a.floors?.buildings?.name || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusColors[a.compliance_status] as any}>
                      {a.compliance_status.replace(/_/g, " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {a.last_service_date &&
                    !Number.isNaN(new Date(a.last_service_date).getTime())
                      ? format(new Date(a.last_service_date), "dd MMM yyyy")
                      : "—"}
                  </TableCell>

                  <TableCell
                    className={
                      a.next_inspection_due &&
                      new Date(a.next_inspection_due) < new Date()
                        ? "text-destructive font-medium"
                        : ""
                    }
                  >
                    {a.next_inspection_due
                      ? format(new Date(a.next_inspection_due), "dd MMM yyyy")
                      : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
