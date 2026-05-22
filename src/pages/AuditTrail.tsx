import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { listAuditLogs } from "@/services/auditTrail";
import {
  History,
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  Eye,
  ArrowRight,
  Calendar,
  User,
  Database,
} from "lucide-react";
import { format } from "date-fns";

const actionIcon = (action: string) => {
  switch (action) {
    case "INSERT":
      return <Plus className="h-4 w-4 text-status-compliant" />;
    case "UPDATE":
      return <Pencil className="h-4 w-4 text-status-attention" />;
    case "DELETE":
      return <Trash2 className="h-4 w-4 text-status-non-compliant" />;
    default:
      return <Eye className="h-4 w-4 text-muted-foreground" />;
  }
};

const actionBadgeVariant = (action: string) => {
  switch (action) {
    case "INSERT":
      return "default";
    case "UPDATE":
      return "secondary";
    case "DELETE":
      return "destructive";
    default:
      return "outline";
  }
};

const tableDisplayName = (tableName: string) => {
  const names: Record<string, string> = {
    doors: "Doors",
    surveys: "Surveys",
    buildings: "Buildings",
    floors: "Floors",
    customers: "Customers",
    quotations: "Quotations",
    quotation_items: "Quotation Items",
    work_orders: "Work Orders",
    survey_defects: "Survey Defects",
    survey_photos: "Survey Photos",
    building_surveys: "Building Surveys",
    user_roles: "User Roles",
    profiles: "Profiles",
  };
  return names[tableName] || tableName;
};

const AuditTrail = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [tableFilter, setTableFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data: logs, isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const { results } = await listAuditLogs({ limit: 500 });
      return results;
    },
  });

  // Get unique tables for filter
  const tables = [
    ...new Set(logs?.map((l: any) => l.model_name || l.table_name) || []),
  ];

  // Filter logs
  const filteredLogs =
    logs?.filter((log: any) => {
      const tableName = log.model_name || log.table_name || "";
      const recordId = log.object_id || log.record_id || "";
      const matchesSearch =
        tableName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recordId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        JSON.stringify(log.changes || log.old_values || {})
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      const matchesTable = tableFilter === "all" || tableName === tableFilter;
      const matchesAction =
        actionFilter === "all" || log.action === actionFilter;
      return matchesSearch && matchesTable && matchesAction;
    }) || [];

  const clearFilters = () => {
    setSearchTerm("");
    setTableFilter("all");
    setActionFilter("all");
  };

  const hasActiveFilters =
    searchTerm || tableFilter !== "all" || actionFilter !== "all";

  // Calculate stats
  const stats = {
    total: logs?.length || 0,
    inserts: logs?.filter((l: any) => l.action === "INSERT").length || 0,
    updates: logs?.filter((l: any) => l.action === "UPDATE").length || 0,
    deletes: logs?.filter((l: any) => l.action === "DELETE").length || 0,
  };

  const formatChanges = (oldValues: any, newValues: any) => {
    if (!oldValues && !newValues) return [];

    const changes: { field: string; from: any; to: any }[] = [];
    const allKeys = new Set([
      ...Object.keys(oldValues || {}),
      ...Object.keys(newValues || {}),
    ]);

    allKeys.forEach((key) => {
      // Skip timestamps and IDs for cleaner display
      if (["id", "created_at", "updated_at"].includes(key)) return;

      const oldVal = oldValues?.[key];
      const newVal = newValues?.[key];

      if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        changes.push({ field: key, from: oldVal, to: newVal });
      }
    });

    return changes;
  };

  const formatValue = (value: any) => {
    if (value === null || value === undefined)
      return <span className="text-muted-foreground italic">null</span>;
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6" />
            Audit Trail
          </h1>
          <p className="text-muted-foreground">
            Immutable record of all system changes for Golden Thread compliance
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card
            className="cursor-pointer hover:border-primary/50"
            onClick={() => setActionFilter("all")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Total Events</p>
                </div>
                <Database className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-compliant/50"
            onClick={() => setActionFilter("INSERT")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-compliant">
                    {stats.inserts}
                  </p>
                  <p className="text-xs text-muted-foreground">Creations</p>
                </div>
                <Plus className="h-8 w-8 text-status-compliant/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-attention/50"
            onClick={() => setActionFilter("UPDATE")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-attention">
                    {stats.updates}
                  </p>
                  <p className="text-xs text-muted-foreground">Updates</p>
                </div>
                <Pencil className="h-8 w-8 text-status-attention/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-non-compliant/50"
            onClick={() => setActionFilter("DELETE")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-non-compliant">
                    {stats.deletes}
                  </p>
                  <p className="text-xs text-muted-foreground">Deletions</p>
                </div>
                <Trash2 className="h-8 w-8 text-status-non-compliant/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by table, action, or content..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={tableFilter} onValueChange={setTableFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Table" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tables</SelectItem>
                  {tables.map((table) => (
                    <SelectItem key={table} value={table}>
                      {tableDisplayName(table)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="w-full md:w-[140px]">
                  <SelectValue placeholder="Action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="INSERT">Created</SelectItem>
                  <SelectItem value="UPDATE">Updated</SelectItem>
                  <SelectItem value="DELETE">Deleted</SelectItem>
                </SelectContent>
              </Select>
              {hasActiveFilters && (
                <Button variant="ghost" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Audit Log Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                {filteredLogs.length} event
                {filteredLogs.length !== 1 ? "s" : ""}
                {hasActiveFilters ? " (filtered)" : ""}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Building Safety Act 2022 • Golden Thread Compliance
              </p>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading audit trail...</p>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <History className="h-12 w-12 text-muted-foreground/30" />
                <p className="text-muted-foreground">
                  {hasActiveFilters
                    ? "No events match your filters"
                    : "No audit events recorded yet"}
                </p>
                {hasActiveFilters && (
                  <Button variant="link" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Table</TableHead>
                      <TableHead>Record ID</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Summary</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map((log: any) => {
                      const tableName = log.model_name || log.table_name || "";
                      const recordId = log.object_id || log.record_id || "";
                      const userName =
                        log.user_name ||
                        log.profiles?.full_name ||
                        log.user_email ||
                        log.profiles?.email ||
                        "System";
                      const logChanges = log.changes || {};
                      const changeKeys = Object.keys(logChanges);
                      return (
                        <TableRow
                          key={log.id}
                          className="cursor-pointer hover:bg-muted/50"
                        >
                          <TableCell className="whitespace-nowrap">
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              {format(
                                new Date(log.timestamp || log.created_at),
                                "dd MMM yyyy",
                              )}
                              <span className="text-muted-foreground">
                                {format(
                                  new Date(log.timestamp || log.created_at),
                                  "HH:mm:ss",
                                )}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {actionIcon(log.action)}
                              <Badge variant={actionBadgeVariant(log.action)}>
                                {log.action}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {tableDisplayName(tableName)}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {recordId ? `${recordId.substring(0, 8)}...` : "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm">{userName}</span>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[200px]">
                            {log.action === "INSERT" && (
                              <span className="text-sm text-muted-foreground">
                                New record created
                              </span>
                            )}
                            {log.action === "DELETE" && (
                              <span className="text-sm text-muted-foreground">
                                Record deleted
                              </span>
                            )}
                            {log.action === "UPDATE" &&
                              changeKeys.length > 0 && (
                                <span className="text-sm text-muted-foreground">
                                  {changeKeys.length} field
                                  {changeKeys.length !== 1 ? "s" : ""} changed
                                </span>
                              )}
                            {log.object_repr && (
                              <span className="text-sm text-muted-foreground">
                                {log.object_repr}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedLog(log)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedLog && actionIcon(selectedLog.action)}
              Audit Event Details
            </DialogTitle>
          </DialogHeader>
          {selectedLog &&
            (() => {
              const tableName =
                selectedLog.model_name || selectedLog.table_name || "";
              const recordId =
                selectedLog.object_id || selectedLog.record_id || "";
              const userName =
                selectedLog.user_name ||
                selectedLog.profiles?.full_name ||
                selectedLog.user_email ||
                selectedLog.profiles?.email ||
                "System";
              const logChanges = selectedLog.changes || {};
              const changeEntries = Object.entries(logChanges);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Timestamp</p>
                      <p className="font-medium">
                        {format(
                          new Date(
                            selectedLog.timestamp || selectedLog.created_at,
                          ),
                          "dd MMM yyyy HH:mm:ss",
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Action</p>
                      <Badge variant={actionBadgeVariant(selectedLog.action)}>
                        {selectedLog.action}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Table</p>
                      <p className="font-medium">
                        {tableDisplayName(tableName)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Record ID</p>
                      <p className="font-mono text-xs">{recordId}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">User</p>
                      <p className="font-medium">{userName}</p>
                    </div>
                  </div>

                  {selectedLog.action === "UPDATE" &&
                    changeEntries.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">Changes</p>
                        <div className="space-y-2">
                          {changeEntries.map(
                            ([field, value]: [string, any], idx: number) => (
                              <div
                                key={idx}
                                className="bg-muted/50 rounded-lg p-3"
                              >
                                <p className="text-sm font-medium capitalize mb-1">
                                  {field.replace(/_/g, " ")}
                                </p>
                                <div className="flex items-center gap-2 text-sm">
                                  {Array.isArray(value) &&
                                  value.length === 2 ? (
                                    <>
                                      <span className="text-status-non-compliant line-through">
                                        {formatValue(value[0])}
                                      </span>
                                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                      <span className="text-status-compliant">
                                        {formatValue(value[1])}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-status-compliant">
                                      {formatValue(value)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}

                  {selectedLog.action === "INSERT" &&
                    Object.keys(logChanges).length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">
                          Created Values
                        </p>
                        <pre className="bg-muted/50 rounded-lg p-3 text-xs overflow-x-auto">
                          {JSON.stringify(logChanges, null, 2)}
                        </pre>
                      </div>
                    )}

                  {selectedLog.action === "DELETE" &&
                    Object.keys(logChanges).length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">
                          Deleted Values
                        </p>
                        <pre className="bg-muted/50 rounded-lg p-3 text-xs overflow-x-auto">
                          {JSON.stringify(logChanges, null, 2)}
                        </pre>
                      </div>
                    )}
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default AuditTrail;
