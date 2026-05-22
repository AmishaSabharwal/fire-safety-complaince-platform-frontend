import { useEffect, useState } from "react";
import { getSurveyReport } from "@/services/reports";
import { listBuildingSurveys } from "@/services/surveys";
import { listUsers } from "@/services/users";
import { getCompanyProfile } from "@/services/settings";
import { api } from "@/lib/api";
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
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Download,
  ClipboardList,
  Building2,
  Users,
  CheckCircle2,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";

interface SurveyReportProps {
  dateFrom: string;
  dateTo: string;
}

const statusColors: Record<string, string> = {
  draft: "secondary",
  in_progress: "default",
  submitted: "default",
  under_review: "default",
  approved: "default",
  rejected: "destructive",
};

const BAR_COLORS: Record<string, string> = {
  draft: "hsl(var(--muted-foreground))",
  in_progress: "hsl(var(--chart-2))",
  submitted: "hsl(var(--primary))",
  completed: "hsl(var(--chart-3))",
  under_review: "hsl(var(--chart-4))",
  approved: "hsl(var(--chart-5))",
  rejected: "hsl(var(--destructive))",
};

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--destructive))",
  "hsl(var(--muted-foreground))",
];

export function SurveyReport({ dateFrom, dateTo }: SurveyReportProps) {
  const [surveys, setSurveys] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [company, setCompany] = useState<any>(null);
  const [assetCounts, setAssetCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [surveyData, users, companyData] = await Promise.all([
          listBuildingSurveys({ date_from: dateFrom, date_to: dateTo }),
          listUsers(),
          getCompanyProfile().catch(() => null),
        ]);

        setSurveys(
          surveyData.map((s: any) => ({
            ...s,
            buildings: { name: s.building_name, address: s.building_address },
          })),
        );
        setCompany(companyData);

        const map: Record<string, string> = {};
        (users || []).forEach((pr: any) => {
          map[pr.user_id] = pr.full_name || pr.email;
        });
        setProfiles(map);

        // Get asset survey counts from the survey data itself
        const counts: Record<string, number> = {};
        surveyData.forEach((s: any) => {
          counts[s.id] = s.surveyed_assets || s.total_assets || 0;
        });
        setAssetCounts(counts);
      } catch (err) {
        console.error("Failed to load survey report data:", err);
      }
      setLoading(false);
    }
    load();
  }, [dateFrom, dateTo]);

  // Metrics
  const byStatus = surveys.reduce(
    (acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const approvedCount = byStatus["completed"] || 0;
  const completionRate =
    surveys.length > 0 ? Math.round((approvedCount / surveys.length) * 100) : 0;
  const totalAssetsSurveyed = Object.values(assetCounts).reduce(
    (sum: number, c) => sum + (c as number),
    0,
  );

  const statusChartData = Object.entries(byStatus).map(([status, count]) => ({
    status: status.replace(/_/g, " "),
    count,
    key: status,
  }));

  // Group by building
  const byBuilding = surveys.reduce(
    (acc, s) => {
      const bName = s.buildings?.name || "Unknown";
      if (!acc[bName])
        acc[bName] = {
          name: bName,
          address: s.buildings?.address || "",
          surveys: [],
        };
      acc[bName].surveys.push(s);
      return acc;
    },
    {} as Record<string, { name: string; address: string; surveys: any[] }>,
  );

  // Surveyor performance
  const bySurveyor = surveys.reduce(
    (acc, s) => {
      const name = profiles[s.surveyor_id] || "Unknown";
      if (!acc[name]) acc[name] = { name, total: 0, completed: 0 };
      acc[name].total++;
      if (s.status === "completed" || s.status === "submitted")
        acc[name].completed++;
      return acc;
    },
    {} as Record<string, { name: string; total: number; completed: number }>,
  );

  const handleExport = () => {
    exportToCsv(
      "survey-report",
      surveys.map((s) => ({
        building: s.buildings?.name || "—",
        address: s.buildings?.address || "—",
        surveyor: profiles[s.surveyor_id] || "Unknown",
        date: s.survey_date,
        status: s.status,
        assets_surveyed: assetCounts[s.id] || 0,
      })),
      [
        { key: "building", label: "Building" },
        { key: "address", label: "Address" },
        { key: "surveyor", label: "Surveyor" },
        { key: "date", label: "Date" },
        { key: "status", label: "Status" },
        { key: "assets_surveyed", label: "Assets Surveyed" },
      ],
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8 print:space-y-6">
      {/* ── Report Header ── */}
      <div className="flex items-start justify-between print:mb-4">
        <div className="space-y-1">
          {company?.logo_url && (
            <img
              src={company.logo_url}
              alt="Company logo"
              className="h-10 mb-2 print:h-8"
            />
          )}
          <h2 className="text-xl font-bold tracking-tight">
            Fire Safety Survey Report
          </h2>
          <p className="text-sm text-muted-foreground">
            {format(new Date(dateFrom), "dd MMM yyyy")} —{" "}
            {format(new Date(dateTo), "dd MMM yyyy")}
          </p>
          {company?.company_name && (
            <p className="text-xs text-muted-foreground">
              {company.company_name}
            </p>
          )}
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <FileText className="h-4 w-4 mr-1" />
            Print
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* ── Executive Summary ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Executive Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <ClipboardList className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">
                  Total Surveys
                </span>
              </div>
              <span className="text-2xl font-bold">{surveys.length}</span>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">
                  Completion Rate
                </span>
              </div>
              <span className="text-2xl font-bold">{completionRate}%</span>
              <Progress value={completionRate} className="h-1 mt-1.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Building2 className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">Buildings</span>
              </div>
              <span className="text-2xl font-bold">
                {Object.keys(byBuilding).length}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">
                  Assets Surveyed
                </span>
              </div>
              <span className="text-2xl font-bold">{totalAssetsSurveyed}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Status Breakdown ── */}
      {statusChartData.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={40}
                    paddingAngle={2}
                    label={({ status, count }) => `${status} (${count})`}
                    labelLine={false}
                  >
                    {statusChartData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={
                          BAR_COLORS[entry.key] ||
                          PIE_COLORS[i % PIE_COLORS.length]
                        }
                      />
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
                Surveys by Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={statusChartData} layout="vertical">
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11 }}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="status"
                    tick={{ fontSize: 11 }}
                    width={90}
                  />
                  <Tooltip />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {statusChartData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={BAR_COLORS[entry.key] || "hsl(var(--primary))"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Surveys by Building ── */}
      {Object.keys(byBuilding).length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Surveys by Building
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.values(byBuilding).map((group: any) => (
              <div key={group.name}>
                <div className="flex items-baseline justify-between mb-2">
                  <div>
                    <h4 className="text-sm font-semibold">{group.name}</h4>
                    {group.address && (
                      <p className="text-xs text-muted-foreground">
                        {group.address}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {group.surveys.length} survey
                    {group.surveys.length !== 1 ? "s" : ""}
                  </Badge>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {["draft", "in_progress", "completed", "submitted"].map(
                    (st) => {
                      const count = group.surveys.filter(
                        (s: any) => s.status === st,
                      ).length;
                      if (count === 0) return null;
                      return (
                        <div key={st} className="text-xs">
                          <span className="text-muted-foreground capitalize">
                            {st.replace(/_/g, " ")}:{" "}
                          </span>
                          <span className="font-medium">{count}</span>
                        </div>
                      );
                    },
                  )}
                </div>
                <Separator className="mt-3" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── Surveyor Performance ── */}
      {Object.keys(bySurveyor).length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Surveyor Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Surveyor</TableHead>
                  <TableHead className="text-right">Surveys</TableHead>
                  <TableHead className="text-right">Completed</TableHead>
                  <TableHead className="text-right">Completion Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.values(bySurveyor).map((sv: any) => {
                  const rate =
                    sv.total > 0
                      ? Math.round((sv.completed / sv.total) * 100)
                      : 0;
                  return (
                    <TableRow key={sv.name}>
                      <TableCell className="font-medium">{sv.name}</TableCell>
                      <TableCell className="text-right">{sv.total}</TableCell>
                      <TableCell className="text-right">
                        {sv.completed}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Progress value={rate} className="h-1 w-16" />
                          <span className="text-xs text-muted-foreground w-8">
                            {rate}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Detailed Survey Table ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Detailed Survey Log
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Building</TableHead>
                <TableHead className="hidden sm:table-cell">Address</TableHead>
                <TableHead>Surveyor</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Assets</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {surveys.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No surveys found in this date range
                  </TableCell>
                </TableRow>
              ) : (
                surveys.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      {s.buildings?.name || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground hidden sm:table-cell max-w-[200px] truncate">
                      {s.buildings?.address || "—"}
                    </TableCell>
                    <TableCell>
                      {profiles[s.surveyor_id] || "Unknown"}
                    </TableCell>
                    <TableCell>
                      {format(new Date(s.survey_date), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      {assetCounts[s.id] || 0}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={statusColors[s.status] as any}
                        className="capitalize text-[10px]"
                      >
                        {s.status.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ── Report Footer ── */}
      <div className="text-center text-xs text-muted-foreground pt-4 border-t print:mt-8">
        <p>
          Report generated on {format(new Date(), "dd MMMM yyyy 'at' HH:mm")}
          {company?.company_name && ` • ${company.company_name}`}
        </p>
        <p className="mt-0.5">
          This report is for internal use only and should be treated as
          confidential.
        </p>
      </div>
    </div>
  );
}
