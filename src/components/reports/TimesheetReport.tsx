import { useEffect, useState } from "react";
import { getTimesheetReport } from "@/services/reports";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Clock, CheckCircle, AlertCircle } from "lucide-react";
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

interface TimesheetReportProps {
  dateFrom: string;
  dateTo: string;
}

const activityLabels: Record<string, string> = {
  survey: "Survey",
  work_order: "Work Order",
  quotation: "Quotation",
  qa_review: "QA Review",
  site_work: "Site Work",
  admin: "Admin",
  other: "Other",
};

const statusColors: Record<string, string> = {
  in_progress: "secondary",
  submitted: "default",
  approved: "default",
  rejected: "destructive",
};

const statusLabels: Record<string, string> = {
  in_progress: "In Progress",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
};

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--muted-foreground))",
  "hsl(var(--accent))",
];

export function TimesheetReport({ dateFrom, dateTo }: TimesheetReportProps) {
  const { user, isAdmin, isManagement } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [activityFilter, setActivityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const canSeeAll = isAdmin || isManagement;
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const report = await getTimesheetReport({
          date_from: dateFrom,
          date_to: dateTo,
        });
        const reportEntries = report.entries || report || [];
        setEntries(reportEntries);

        if (canSeeAll && report.users) {
          const map: Record<string, string> = {};
          (report.users || []).forEach((u: any) => {
            map[u.id || u.user_id] = u.full_name || u.email;
          });
          setProfiles(map);
        } else if (canSeeAll) {
          // Build profiles map from entries' user_name field
          const map: Record<string, string> = {};
          reportEntries.forEach((e: any) => {
            if (e.user && e.user_name) {
              map[e.user] = e.user_name;
            }
          });
          setProfiles(map);
        }
      } catch (e) {
        console.error("Failed to load timesheet report", e);
        setEntries([]);
      }
      setLoading(false);
    }
    load();
  }, [dateFrom, dateTo, canSeeAll]);

  const filtered = entries.filter((e) => {
    if (activityFilter !== "all" && e.activity_type !== activityFilter)
      return false;
    if (statusFilter !== "all" && e.status !== statusFilter) return false;
    if (userFilter !== "all" && e.user !== userFilter) return false;
    return true;
  });

  const totalHours = filtered.reduce((s, e) => s + Number(e.hours), 0);
  const approvedHours = filtered
    .filter((e) => e.status === "approved")
    .reduce((s, e) => s + Number(e.hours), 0);
  const pendingHours = filtered
    .filter((e) => e.status === "submitted")
    .reduce((s, e) => s + Number(e.hours), 0);

  // Chart data: hours by activity type
  const activityData = Object.entries(
    filtered.reduce(
      (acc, e) => {
        const label = activityLabels[e.activity_type] || e.activity_type;
        acc[label] = (acc[label] || 0) + Number(e.hours);
        return acc;
      },
      {} as Record<string, number>,
    ),
  ).map(([name, hours]) => ({ name, hours }));

  // Chart data: hours by date
  const dailyData = Object.entries(
    filtered.reduce(
      (acc, e) => {
        acc[e.date] = (acc[e.date] || 0) + Number(e.hours);
        return acc;
      },
      {} as Record<string, number>,
    ),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, hours]) => ({
      date: format(new Date(date), "dd MMM"),
      hours,
    }));

  // Unique users for filter
  const uniqueUsers = [...new Set(entries.map((e) => e.user))];

  const handleExport = () => {
    exportToCsv("timesheet-report", filtered, [
      { key: "date", label: "Date" },
      { key: "activity_type", label: "Activity" },
      { key: "hours", label: "Hours" },
      { key: "status", label: "Status" },
      { key: "description", label: "Description" },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Hours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">
                {totalHours.toFixed(1)}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Approved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold">
                {approvedHours.toFixed(1)}h
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <span className="text-2xl font-bold">
                {pendingHours.toFixed(1)}h
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Hours by Day
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={dailyData}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="hours"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                By Activity Type
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={activityData}
                    dataKey="hours"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {activityData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Select value={activityFilter} onValueChange={setActivityFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Activity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Activities</SelectItem>
            {Object.entries(activityLabels).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        {canSeeAll && uniqueUsers.length > 0 && (
          <Select value={userFilter} onValueChange={setUserFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="User" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {uniqueUsers.map((uid) => (
                <SelectItem key={uid} value={uid}>
                  {profiles[uid] || "Unknown"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          className="ml-auto"
        >
          <Download className="h-4 w-4 mr-1" />
          Export CSV
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              {canSeeAll && <TableHead>User</TableHead>}
              <TableHead>Date</TableHead>
              <TableHead>Activity</TableHead>
              <TableHead className="text-right">Hours</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={canSeeAll ? 6 : 5}
                  className="text-center py-8 text-muted-foreground"
                >
                  Loading...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canSeeAll ? 6 : 5}
                  className="text-center py-8 text-muted-foreground"
                >
                  No timesheet entries found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((e) => (
                <TableRow key={e.id}>
                  {canSeeAll && (
                    <TableCell className="font-medium">
                      {profiles[e.user] || "Unknown"}
                    </TableCell>
                  )}
                  <TableCell>
                    {format(new Date(e.date), "dd MMM yyyy")}
                  </TableCell>
                  <TableCell>
                    {activityLabels[e.activity_type] || e.activity_type}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {Number(e.hours).toFixed(1)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusColors[e.status] as any}>
                      {statusLabels[e.status] || e.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {e.description || "—"}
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
