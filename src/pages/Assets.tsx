import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listAssets } from "@/services/assets";
import {
  Package,
  Search,
  Filter,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Wrench,
  HelpCircle,
  QrCode,
} from "lucide-react";
import {
  SortableTableHead,
  useSort,
} from "@/components/ui/sortable-table-head";
import {
  getAssetTypeLabel,
  getAssetTypeIcon,
  ASSET_TYPE_CONFIG,
} from "@/lib/assetTypes";

const statusBadgeVariant = (status: string) => {
  switch (status) {
    case "compliant":
      return "default";
    case "non_compliant":
      return "destructive";
    default:
      return "secondary";
  }
};

const statusIcon = (status: string) => {
  switch (status) {
    case "compliant":
      return <CheckCircle2 className="h-4 w-4 text-status-compliant" />;
    case "non_compliant":
      return <AlertTriangle className="h-4 w-4 text-status-non-compliant" />;
    case "requires_inspection":
      return <Clock className="h-4 w-4 text-status-attention" />;
    case "work_in_progress":
      return <Wrench className="h-4 w-4 text-status-in-progress" />;
    default:
      return <HelpCircle className="h-4 w-4 text-muted-foreground" />;
  }
};

const Assets = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [buildingFilter, setBuildingFilter] = useState<string>("all");
  const [customerFilter, setCustomerFilter] = useState<string>("all");
  const { sortColumn, sortDirection, handleSort } = useSort("reference", "asc");

  const { data: assets, isLoading } = useQuery({
    queryKey: ["assets"],
    queryFn: () => listAssets(),
  });

  const buildings =
    assets?.reduce((acc: { id: string; name: string }[], asset: any) => {
      const buildingName =
        asset?.building_name || asset?.floors?.buildings?.name;
      const buildingId = asset?.building_id || asset?.floors?.buildings?.id;
      if (
        buildingName &&
        buildingId &&
        !acc.find((b) => b?.id === buildingId)
      ) {
        acc.push({ id: buildingId, name: buildingName });
      }
      return acc;
    }, []) || [];

  const customers =
    assets?.reduce((acc: { id: string; name: string }[], asset: any) => {
      const customerName =
        asset?.customer_name || asset?.floors?.buildings?.customers?.name;
      const customerId =
        asset?.customer_id || asset?.floors?.buildings?.customers?.id;
      if (customerName && customerId && !acc.find((c) => c.id === customerId)) {
        acc.push({ id: customerId, name: customerName });
      }
      return acc;
    }, []) || [];

  const filteredAssets =
    assets?.filter((asset: any) => {
      const matchesSearch =
        asset?.asset_reference
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        asset?.manufacturer?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset?.model?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || asset?.compliance_status === statusFilter;
      const matchesType =
        typeFilter === "all" || asset?.asset_type === typeFilter;
      const matchesBuilding =
        buildingFilter === "all" ||
        (asset?.building_id || asset?.floors?.buildings?.id) === buildingFilter;
      const matchesCustomer =
        customerFilter === "all" ||
        (asset?.customer_id || asset?.floors?.buildings?.customers?.id) ===
          customerFilter;
      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesBuilding &&
        matchesCustomer
      );
    }) || [];

  const sortedAssets = [...filteredAssets].sort((a: any, b: any) => {
    let cmp = 0;
    switch (sortColumn) {
      case "reference":
        cmp = a?.asset_reference.localeCompare(b?.asset_reference);
        break;
      case "type":
        cmp = (a?.asset_type || "").localeCompare(b?.asset_type || "");
        break;
      case "status":
        cmp = (a?.compliance_status || "").localeCompare(
          b?.compliance_status || "",
        );
        break;
      case "fire_rating":
        cmp = (a?.fire_rating || "").localeCompare(b?.fire_rating || "");
        break;
      case "customer":
        cmp = (
          a?.customer_name ||
          a?.floors?.buildings?.customers?.name ||
          ""
        ).localeCompare(
          b?.customer_name || b?.floors?.buildings?.customers?.name || "",
        );
        break;
      case "building":
        cmp = (
          a?.building_name ||
          a?.floors?.buildings?.name ||
          ""
        ).localeCompare(b?.building_name || b?.floors?.buildings?.name || "");
        break;
      case "floor":
        cmp = (a?.floor_name || a?.floors?.name || "").localeCompare(
          b?.floor_name || b?.floors?.name || "",
        );
        break;
    }
    return sortDirection === "asc" ? cmp : -cmp;
  });

  const stats = {
    total: assets?.length || 0,
    compliant:
      assets?.filter((a: any) => a?.compliance_status === "compliant")
        ?.length || 0,
    nonCompliant:
      assets?.filter((a: any) => a?.compliance_status === "non_compliant")
        ?.length || 0,
    requiresInspection:
      assets?.filter((a: any) => a?.compliance_status === "requires_inspection")
        ?.length || 0,
    workInProgress:
      assets?.filter((a: any) => a?.compliance_status === "work_in_progress")
        ?.length || 0,
    notInspected:
      assets?.filter((a: any) => a?.compliance_status === "not_inspected")
        ?.length || 0,
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setTypeFilter("all");
    setBuildingFilter("all");
    setCustomerFilter("all");
  };

  const hasActiveFilters =
    searchTerm ||
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    buildingFilter !== "all" ||
    customerFilter !== "all";

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Package className="h-6 w-6" />
              Asset Registry
            </h1>
            <p className="text-muted-foreground">
              Complete fire safety asset inventory across all properties
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card
            className="cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => setStatusFilter("all")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">{stats?.total}</p>
                  <p className="text-xs text-muted-foreground">Total Assets</p>
                </div>
                <Package className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-compliant/50 transition-colors"
            onClick={() => setStatusFilter("compliant")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-compliant">
                    {stats?.compliant}
                  </p>
                  <p className="text-xs text-muted-foreground">Compliant</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-status-compliant/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-non-compliant/50 transition-colors"
            onClick={() => setStatusFilter("non_compliant")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-non-compliant">
                    {stats?.nonCompliant}
                  </p>
                  <p className="text-xs text-muted-foreground">Non-Compliant</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-status-non-compliant/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-attention/50 transition-colors"
            onClick={() => setStatusFilter("requires_inspection")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-attention">
                    {stats?.requiresInspection}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Needs Inspection
                  </p>
                </div>
                <Clock className="h-8 w-8 text-status-attention/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-status-in-progress/50 transition-colors"
            onClick={() => setStatusFilter("work_in_progress")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-status-in-progress">
                    {stats?.workInProgress}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Work in Progress
                  </p>
                </div>
                <Wrench className="h-8 w-8 text-status-in-progress/50" />
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-muted-foreground/50 transition-colors"
            onClick={() => setStatusFilter("not_inspected")}
          >
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">{stats?.notInspected}</p>
                  <p className="text-xs text-muted-foreground">Not Inspected</p>
                </div>
                <HelpCircle className="h-8 w-8 text-muted-foreground/50" />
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
                  placeholder="Search by reference, manufacturer, or model..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Asset Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {Object.entries(ASSET_TYPE_CONFIG)?.map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="compliant">Compliant</SelectItem>
                  <SelectItem value="non_compliant">Non-Compliant</SelectItem>
                  <SelectItem value="requires_inspection">
                    Requires Inspection
                  </SelectItem>
                  <SelectItem value="work_in_progress">
                    Work in Progress
                  </SelectItem>
                  <SelectItem value="not_inspected">Not Inspected</SelectItem>
                </SelectContent>
              </Select>
              <Select value={customerFilter} onValueChange={setCustomerFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  {customers?.map((c) => (
                    <SelectItem key={c?.id} value={c?.id}>
                      {c?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={buildingFilter} onValueChange={setBuildingFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Building" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Buildings</SelectItem>
                  {buildings?.map((b) => (
                    <SelectItem key={b?.id} value={b?.id}>
                      {b?.name}
                    </SelectItem>
                  ))}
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

        {/* Asset Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {filteredAssets?.length} asset
              {filteredAssets?.length !== 1 ? "s" : ""}
              {hasActiveFilters ? " (filtered)" : ""}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading assets...</p>
              </div>
            ) : filteredAssets?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <Package className="h-12 w-12 text-muted-foreground/30" />
                <p className="text-muted-foreground">
                  {hasActiveFilters
                    ? "No assets match your filters"
                    : "No assets registered yet"}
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
                      <SortableTableHead
                        column="reference"
                        label="Reference"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="type"
                        label="Type"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="status"
                        label="Status"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="fire_rating"
                        label="Fire Rating"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="customer"
                        label="Customer"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="building"
                        label="Building"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="floor"
                        label="Floor"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <TableHead className="text-center">QR</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedAssets.map((a: any) => {
                      const TypeIcon = getAssetTypeIcon(a?.asset_type);
                      return (
                        <TableRow
                          key={a?.id}
                          className="cursor-pointer hover:bg-muted/50"
                        >
                          <TableCell className="font-medium">
                            <Link
                              to={`/assets/${a?.id}`}
                              className="hover:underline text-primary"
                            >
                              {a?.asset_reference}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <TypeIcon className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-sm">
                                {getAssetTypeLabel(a?.asset_type)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {statusIcon(a?.compliance_status)}
                              <Badge
                                variant={statusBadgeVariant(
                                  a?.compliance_status,
                                )}
                              >
                                {String(a?.compliance_status)
                                  .split("_")
                                  .join(" ")}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            {a?.fire_rating ? (
                              <Badge variant="outline">{a?.fire_rating}</Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {a?.customer_name ||
                              a?.floors?.buildings?.customers?.name ||
                              "—"}
                          </TableCell>
                          <TableCell>
                            {a?.building_name || a?.floors?.buildings?.name ? (
                              <Link
                                to={`/buildings/${a?.building_id || a?.floors?.buildings?.id}`}
                                className="hover:underline flex items-center gap-1"
                              >
                                <Building2 className="h-3 w-3" />
                                {a?.building_name || a?.floors?.buildings?.name}
                              </Link>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell>
                            {a?.floor_name || a?.floors?.name || "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            {a?.qr_code ? (
                              <QrCode className="h-4 w-4 text-primary mx-auto" />
                            ) : (
                              <span className="text-muted-foreground/50">
                                -
                              </span>
                            )}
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
    </AppLayout>
  );
};

export default Assets;
