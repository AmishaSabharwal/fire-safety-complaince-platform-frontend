import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listWorkOrders } from "@/services/workOrders";
import { Wrench } from "lucide-react";
import { useSort } from "@/components/ui/sortable-table-head";
import { WorkOrderCalendar } from "@/components/work-orders/WorkOrderCalendar";
import { WorkOrderFilters } from "@/components/work-orders/WorkOrderFilters";
import { WorkOrderStatsCards } from "@/components/work-orders/WorkOrderStatsCards";
import { WorkOrderTable, type WorkOrderWithDetails } from "@/components/work-orders/WorkOrderTable";
import { exportToCsv } from "@/lib/exportCsv";
import { isPast } from "date-fns";

export default function WorkOrders() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const { sortColumn, sortDirection, handleSort } = useSort("created");

  const { data: workOrders, isLoading } = useQuery({
    queryKey: ["work-orders-list"],
    queryFn: async () => {
      const data = await listWorkOrders();
      return (data || []).map((wo: any) => ({
        id: wo.id,
        description: wo.description,
        status: wo.status,
        priority: wo.priority,
        created_at: wo.created_at,
        due_date: wo.due_date,
        asset_reference: wo.asset_reference || "Unknown",
        building_name: wo.building_name || "Unknown",
        customer_id: wo.customer || null,
        customer_name: wo.customer_name || "Unknown",
      })) as WorkOrderWithDetails[];
    },
  });

  const customers = useMemo(() => {
    return workOrders?.reduce((acc: { id: string; name: string }[], wo) => {
      if (wo.customer_id && !acc.find(c => c.id === wo.customer_id)) {
        acc.push({ id: wo.customer_id, name: wo.customer_name });
      }
      return acc;
    }, []) || [];
  }, [workOrders]);

  const filteredOrders = useMemo(() => {
    return workOrders?.filter((wo) => {
      const matchesSearch =
        wo.asset_reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
        wo.building_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        wo.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        wo.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || wo.status === statusFilter;
      const matchesCustomer = customerFilter === "all" || wo.customer_id === customerFilter;
      const matchesPriority = priorityFilter === "all" || String(wo.priority || 1) === priorityFilter;
      return matchesSearch && matchesStatus && matchesCustomer && matchesPriority;
    }) || [];
  }, [workOrders, searchTerm, statusFilter, customerFilter, priorityFilter]);

  const sortedOrders = useMemo(() => {
    const sorted = [...filteredOrders];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortColumn) {
        case "asset": cmp = a.asset_reference.localeCompare(b.asset_reference); break;
        case "customer": cmp = a.customer_name.localeCompare(b.customer_name); break;
        case "building": cmp = a.building_name.localeCompare(b.building_name); break;
        case "description": cmp = (a.description || "").localeCompare(b.description || ""); break;
        case "priority": cmp = (a.priority || 0) - (b.priority || 0); break;
        case "status": cmp = a.status.localeCompare(b.status); break;
        case "due_date": cmp = (a.due_date || "").localeCompare(b.due_date || ""); break;
        case "created": cmp = a.created_at.localeCompare(b.created_at); break;
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [filteredOrders, sortColumn, sortDirection]);

  const stats = useMemo(() => ({
    created: filteredOrders.filter(w => w.status === "created").length,
    in_progress: filteredOrders.filter(w => w.status === "in_progress").length,
    completed: filteredOrders.filter(w => w.status === "completed").length,
    verified: filteredOrders.filter(w => w.status === "verified").length,
    overdue: filteredOrders.filter(w => w.due_date && w.status !== "verified" && w.status !== "completed" && isPast(new Date(w.due_date))).length,
  }), [filteredOrders]);

  const handleExport = () => {
    exportToCsv("work-orders", sortedOrders, [
      { key: "asset_reference", label: "Asset" },
      { key: "customer_name", label: "Customer" },
      { key: "building_name", label: "Building" },
      { key: "description", label: "Description" },
      { key: "priority", label: "Priority" },
      { key: "status", label: "Status" },
      { key: "due_date", label: "Due Date" },
      { key: "created_at", label: "Created" },
    ]);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wrench className="h-6 w-6" />
            Work Orders
          </h1>
          <p className="text-muted-foreground">Manage remediation work orders across all buildings</p>
        </div>

        <WorkOrderFilters
          searchTerm={searchTerm} onSearchChange={setSearchTerm}
          customerFilter={customerFilter} onCustomerFilterChange={setCustomerFilter}
          statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
          priorityFilter={priorityFilter} onPriorityFilterChange={setPriorityFilter}
          viewMode={viewMode} onViewModeChange={setViewMode}
          customers={customers} onExport={handleExport}
        />

        <WorkOrderStatsCards {...stats} />

        {viewMode === "calendar" ? (
          <Card>
            <CardContent className="pt-6">
              <WorkOrderCalendar workOrders={sortedOrders.map((wo) => ({
                id: wo.id,
                status: wo.status,
                created_at: wo.created_at,
                due_date: wo.due_date,
                asset_reference: wo.asset_reference,
                description: wo.description,
              }))} />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Wrench className="h-4 w-4" />
                All Work Orders ({filteredOrders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <WorkOrderTable
                orders={sortedOrders}
                isLoading={isLoading}
                sortColumn={sortColumn}
                sortDirection={sortDirection}
                onSort={handleSort}
                total={filteredOrders.length}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
