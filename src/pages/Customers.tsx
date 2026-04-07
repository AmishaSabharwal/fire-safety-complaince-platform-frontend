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

const Customers = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const navigate = useNavigate();

  const { data: customers, isLoading, refetch } = useQuery({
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
      customer.account_reference?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.primary_contact_email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !statusFilter || customer.contract_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    total: customers?.length || 0,
    active: customers?.filter((c) => c.contract_status === "active").length || 0,
    pending: customers?.filter((c) => c.contract_status === "pending").length || 0,
    inactive: customers?.filter((c) => c.contract_status === "inactive").length || 0,
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active": return "default";
      case "pending": return "secondary";
      case "inactive": return "outline";
      default: return "secondary";
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Customers</h1>
            <p className="text-muted-foreground">Manage your customer accounts</p>
          </div>
          <Button onClick={() => navigate("/customers/new")}>
            <Plus className="mr-2 h-4 w-4" />
            Add Customer
          </Button>
        </div>

        <CustomerListStats
          {...statusCounts}
          onFilterClick={setStatusFilter}
          activeFilter={statusFilter}
        />

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search customers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-sm"
              />
              {statusFilter && (
                <Badge variant="secondary" className="capitalize">
                  {statusFilter}
                  <button className="ml-1" onClick={() => setStatusFilter(null)}>×</button>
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
              <Button variant="link" onClick={() => navigate("/customers/new")} className="mt-2">
                  Add your first customer
                </Button>
              </div>
            ) : (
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
                      <TableCell className="font-medium">{customer.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm">{customer.primary_contact_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {customer.primary_contact_email}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{customer.account_reference || "-"}</TableCell>
                      <TableCell className="text-sm">
                        {(customer as any).industry_sector || "-"}
                      </TableCell>
                      <TableCell>{buildingCounts?.[customer.id] || 0}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(customer.contract_status)}>
                          {customer.contract_status}
                        </Badge>
                      </TableCell>
                      <TableCell>{customer.service_tier || "-"}</TableCell>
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
};

export default Customers;
