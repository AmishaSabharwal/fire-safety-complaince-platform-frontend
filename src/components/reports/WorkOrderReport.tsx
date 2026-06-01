import { useEffect, useState } from "react";
import { listWorkOrders } from "@/services/workOrders";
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
import { Download, Wrench, DollarSign } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface WorkOrderReportProps {
  dateFrom: string;
  dateTo: string;
}

const statusColors: Record<string, string> = {
  created: "secondary",
  in_progress: "default",
  completed: "default",
  verified: "default",
};

const PIE_COLORS = [
  "hsl(var(--muted-foreground))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--primary))",
];

export function WorkOrderReport({ dateFrom, dateTo }: WorkOrderReportProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await listWorkOrders({
          created_after: `${dateFrom}T00:00:00`,
          created_before: `${dateTo}T23:59:59`,
        });
        setOrders(data || []);
      } catch {
        setOrders([]);
      }
      setLoading(false);
    }
    load();
  }, [dateFrom, dateTo]);

  const totalEstimated = orders.reduce(
    (s, o) => s + (Number(o.estimated_cost) || 0),
    0,
  );
  const totalActual = orders.reduce(
    (s, o) => s + (Number(o.actual_cost) || 0),
    0,
  );
  const byStatus = orders.reduce(
    (acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const statusPieData = Object.entries(byStatus).map(([status, count]) => ({
    name: status.replace("_", " "),
    value: count,
  }));
  const costCompareData = [
    { name: "Estimated", value: totalEstimated },
    { name: "Actual", value: totalActual },
  ];

  const handleExport = () => {
    exportToCsv(
      "work-order-report",
      orders.map((o) => ({
        id: o.id.slice(0, 8),
        building: o.building_name || "—",
        priority: o.priority,
        status: o.status,
        estimated_cost: o.estimated_cost || 0,
        actual_cost: o.actual_cost || 0,
        date: format(new Date(o.created_at), "yyyy-MM-dd"),
      })),
      [
        { key: "id", label: "ID" },
        { key: "building", label: "Building" },
        { key: "priority", label: "Priority" },
        { key: "status", label: "Status" },
        { key: "estimated_cost", label: "Est. Cost" },
        { key: "actual_cost", label: "Actual Cost" },
        { key: "date", label: "Date" },
      ],
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{orders.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Est. Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">
                £{totalEstimated.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Actual Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold">
                £{totalActual.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
        {Object.entries(byStatus).map(([status, count]) => (
          <Card key={status}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground capitalize">
                {status.replace("_", " ")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-bold">{count as number}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {orders.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {statusPieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Cost: Estimated vs Actual
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={costCompareData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: number) => `£${val.toLocaleString()}`}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    <Cell fill="hsl(var(--primary))" />
                    <Cell fill="hsl(var(--chart-3))" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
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
              <TableHead>ID</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Est. Cost</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  Loading...
                </TableCell>
              </TableRow>
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-8 text-muted-foreground"
                >
                  No work orders found
                </TableCell>
              </TableRow>
            ) : (
              orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-xs">
                    {o.id.slice(0, 8)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {o.building_name || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={o.priority >= 3 ? "destructive" : "secondary"}
                    >
                      P{o.priority || 1}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusColors[o.status] as any}>
                      {o.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    £{(Number(o.estimated_cost) || 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    £{(Number(o.actual_cost) || 0).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {format(new Date(o.created_at), "dd MMM yyyy")}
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
