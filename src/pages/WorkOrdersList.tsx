import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { listCustomers } from "@/services/customers";
import { getWorkOrderStats, listWorkOrders } from "@/services/workOrders";
import {
  Search,
  Wrench,
  LayoutGrid,
  LayoutList,
  CalendarDays,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

function normalizeText(value: any) {
  return String(value || "").toLowerCase();
}

function priorityLabel(priority: any) {
  if (priority === null || priority === undefined || priority === "")
    return "Low";
  if (typeof priority === "number") {
    if (priority === 3) return "High";
    if (priority === 2) return "Medium";
    return "Low";
  }
  const p = normalizeText(priority);
  if (p.includes("high")) return "High";
  if (p.includes("med")) return "Medium";
  if (p.includes("low")) return "Low";
  return String(priority);
}

function statusLabel(status: any) {
  const s = normalizeText(status);
  if (s === "created") return "Created";
  if (s === "in_progress") return "In Progress";
  if (s === "completed") return "Completed";
  if (s === "verified") return "Verified";
  return String(status || "");
}

function isJobWorkOrder(wo: any) {
  return Number(wo?.defect_count || 0) > 0 && Boolean(wo?.team);
}

export default function WorkOrdersList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [customerId, setCustomerId] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [view, setView] = useState<"list" | "grid">("list");

  const { data: stats } = useQuery({
    queryKey: ["work-orders-stats"],
    queryFn: () => getWorkOrderStats(),
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["work-orders-customers"],
    queryFn: async () => {
      return await listCustomers({ ordering: "name", page_size: 500 });
    },
  });

  const { data: workOrders = [], isLoading } = useQuery({
    queryKey: ["work-orders-list"],
    queryFn: async () => {
      return await listWorkOrders({ ordering: "-created_at", page_size: 500 });
    },
  });

  const filtered = useMemo(() => {
    const q = normalizeText(searchQuery);
    return (workOrders || []).filter((wo: any) => {
      if (isJobWorkOrder(wo)) return false;

      const matchesSearch =
        !q ||
        normalizeText(wo.work_order_number).includes(q) ||
        normalizeText(wo.building_name).includes(q) ||
        normalizeText(wo.customer_name).includes(q) ||
        normalizeText(wo.description).includes(q) ||
        normalizeText(wo.asset_reference).includes(q);

      const matchesCustomer =
        customerId === "all" ||
        String(wo.customer) === customerId ||
        String(wo.customer_id) === customerId;
      const matchesStatus =
        status === "all" || normalizeText(wo.status) === normalizeText(status);
      const matchesPriority =
        priority === "all" ||
        normalizeText(priorityLabel(wo.priority)) === normalizeText(priority);
      return (
        matchesSearch && matchesCustomer && matchesStatus && matchesPriority
      );
    });
  }, [workOrders, searchQuery, customerId, status, priority]);

  const statusCounts = stats?.status_counts || {};

  const openWorkOrder = (wo: any) => {
    if (isJobWorkOrder(wo)) {
      navigate(
        `/work-orders/jobs/${encodeURIComponent(String(wo.id))}/details`,
      );
      return;
    }
    navigate(`/work-orders/${wo.id}`);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Work Orders</h1>
            <p className="text-muted-foreground">
              Manage remediation work orders across all buildings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={view === "list" ? "default" : "outline"}
              size="icon"
              onClick={() => setView("list")}
              aria-label="List view"
            >
              <LayoutList className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "grid" ? "default" : "outline"}
              size="icon"
              onClick={() => setView("grid")}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" aria-label="Calendar">
              <CalendarDays className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-auto sm:flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by asset, building, or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9"
            />
          </div>

          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="All Customers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Customers</SelectItem>
              {customers.map((c: any) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full sm:w-[170px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="created">Created</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="w-full sm:w-[170px]">
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {statusCounts.created || 0}
              </div>
              <div className="text-sm text-muted-foreground">Created</div>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {statusCounts.in_progress || 0}
              </div>
              <div className="text-sm text-muted-foreground">In Progress</div>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {statusCounts.completed || 0}
              </div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {statusCounts.verified || 0}
              </div>
              <div className="text-sm text-muted-foreground">Verified</div>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {stats?.overdue_count || 0}
              </div>
              <div className="text-sm text-muted-foreground">Overdue</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-muted-foreground" />
              <div className="font-medium">
                All Work Orders ({filtered.length})
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-10 text-muted-foreground">
                Loading work orders...
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Wrench className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                <p className="text-muted-foreground">No work orders found</p>
              </div>
            ) : view === "grid" ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((wo: any) => (
                  <button
                    key={wo.id}
                    onClick={() => openWorkOrder(wo)}
                    className="text-left rounded-lg border border-border hover:bg-muted/30 transition-colors p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold">
                        {wo.work_order_number || `WO-${wo.id}`}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {statusLabel(wo.status)}
                      </div>
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                      {wo.description || "No description"}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{wo.customer_name || "Unknown customer"}</span>
                      <span>{priorityLabel(wo.priority)}</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Work Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Building</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((wo: any) => (
                    <TableRow
                      key={wo.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => openWorkOrder(wo)}
                    >
                      <TableCell className="font-medium">
                        {wo.work_order_number || `WO-${wo.id}`}
                      </TableCell>
                      <TableCell>{wo.customer_name || "—"}</TableCell>
                      <TableCell>{wo.building_name || "—"}</TableCell>
                      <TableCell className="max-w-[260px] truncate">
                        {wo.description || "—"}
                      </TableCell>
                      <TableCell>{priorityLabel(wo.priority)}</TableCell>
                      <TableCell>{statusLabel(wo.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
