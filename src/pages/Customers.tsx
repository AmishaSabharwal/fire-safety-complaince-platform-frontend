import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, Search, Building2 } from "lucide-react";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { CustomerListStats } from "@/components/customers/CustomerListStats";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const Customers = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const navigate = useNavigate();
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  const {
    data: customers,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      return await listCustomers({ ordering: "name" });
    },
  });

  // Fetch building counts per customer
  const { data: buildingCounts } = useQuery({
    queryKey: ["customer-building-counts"],
    queryFn: async () => {
      const buildings = await listBuildings();
      const counts: Record<string, number> = {};
      buildings?.forEach((b) => {
        counts[b.customer] = (counts[b.customer] || 0) + 1;
      });
      return counts;
    },
  });

  const filteredCustomers = customers?.filter((customer) => {
    const matchesSearch =
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.account_reference
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      customer.primary_contact_email
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchesStatus =
      !statusFilter || customer.contract_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    total: customers?.length || 0,
    active:
      customers?.filter((c) => c.contract_status === "active").length || 0,
    pending:
      customers?.filter((c) => c.contract_status === "pending").length || 0,
    inactive:
      customers?.filter((c) => c.contract_status === "inactive").length || 0,
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active":
        return "default";
      case "pending":
        return "secondary";
      case "inactive":
        return "outline";
      default:
        return "secondary";
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Customers</h1>
            <p className="text-muted-foreground">
              Manage your customer accounts
            </p>
          </div>
          {canAddCustomer && (
            <Button
              onClick={() => navigate("/customers/new")}
              className="w-full sm:w-auto"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Customer
            </Button>
          )}
        </div>

        <CustomerListStats
          {...statusCounts}
          onFilterClick={setStatusFilter}
          activeFilter={statusFilter}
        />

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-auto sm:flex-1 sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search customers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9"
                />
              </div>
              {statusFilter && (
                <Badge variant="secondary" className="w-fit capitalize">
                  {statusFilter}
                  <button
                    className="ml-1"
                    onClick={() => setStatusFilter(null)}
                  >
                    ×
                  </button>
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading customers...</p>
              </div>
            ) : filteredCustomers?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No customers found</p>
                <Button
                  variant="link"
                  onClick={() => navigate("/customers/new")}
                  className="mt-2"
                >
                  Add your first customer
                </Button>
              </div>
            ) : (
              <>
                {/* Mobile: card/list layout (no horizontal scroll) */}
                <div className="space-y-3 md:hidden">
                  {filteredCustomers?.map((customer) => (
                    <Card
                      key={customer.id}
                      className="cursor-pointer transition-colors hover:bg-muted/50"
                      onClick={() => navigate(`/customers/${customer.id}`)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-semibold leading-snug break-words">
                              {customer.name}
                            </div>
                            <div className="mt-0.5 text-sm text-muted-foreground">
                              {customer.primary_contact_name || "—"}
                            </div>
                          </div>
                          <Badge
                            variant={getStatusVariant(customer.contract_status)}
                            className="shrink-0 capitalize"
                          >
                            {customer.contract_status}
                          </Badge>
                        </div>

                        <div className="mt-2 text-sm text-muted-foreground break-all">
                          {customer.primary_contact_email || "—"}
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
                          <div>
                            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Account Ref
                            </div>
                            <div className="text-sm font-medium">
                              {customer.account_reference || "—"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Buildings
                            </div>
                            <div className="text-sm font-medium">
                              {buildingCounts?.[customer.id] || 0}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Industry
                            </div>
                            <div className="text-sm font-medium">
                              {(customer as any).industry_sector || "—"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                              Service Tier
                            </div>
                            <div className="text-sm font-medium">
                              {customer.service_tier || "—"}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Desktop/tablet: table layout */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Account Ref</TableHead>
                        <TableHead>Industry</TableHead>
                        <TableHead>Buildings</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Service Tier</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCustomers?.map((customer) => (
                        <TableRow
                          key={customer.id}
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => navigate(`/customers/${customer.id}`)}
                        >
                          <TableCell className="font-medium break-words">
                            {customer.name}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm">
                                {customer.primary_contact_name || "—"}
                              </span>
                              <span className="block text-xs text-muted-foreground break-all sm:break-normal sm:truncate sm:max-w-[220px]">
                                {customer.primary_contact_email || "—"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {customer.account_reference || "-"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {(customer as any).industry_sector || "-"}
                          </TableCell>
                          <TableCell>
                            {buildingCounts?.[customer.id] || 0}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={getStatusVariant(
                                customer.contract_status,
                              )}
                              className="capitalize"
                            >
                              {customer.contract_status}
                            </Badge>
                          </TableCell>
                          <TableCell>{customer.service_tier || "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Customers;
