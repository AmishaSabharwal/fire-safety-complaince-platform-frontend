import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  listQuotations,
  downloadQuotationPdf,
  Quotation as QuotationService,
} from "@/services/quotations";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Search, Eye, Download, Loader2 } from "lucide-react";
import {
  SortableTableHead,
  useSort,
} from "@/components/ui/sortable-table-head";
import { format } from "date-fns";
import { toast } from "sonner";

type Quotation = QuotationService & {
  total?: number;
};

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  accepted: "bg-accent/20 text-accent-foreground",
  rejected: "bg-destructive/20 text-destructive",
  expired:
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
};

export default function Quotations() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [customerFilter, setCustomerFilter] = useState<string>("all");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { sortColumn, sortDirection, handleSort } = useSort("created");

  const { data: quotations, isLoading } = useQuery({
    queryKey: ["quotations", statusFilter],
    queryFn: async () => {
      const params: Record<string, any> = {};
      if (statusFilter !== "all") params.status = statusFilter;
      return listQuotations(params) as Promise<Quotation[]>;
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const customers =
    quotations?.reduce((acc: { id: string; name: string }[], q) => {
      const customerName = q.customer_name;
      if (customerName && !acc.find((c) => c.name === customerName)) {
        acc.push({ id: q.customer || customerName, name: customerName });
      }
      return acc;
    }, []) || [];

  const filteredQuotations = quotations?.filter((q) => {
    const matchesCustomer =
      customerFilter === "all" ||
      q.customer === customerFilter ||
      q.customer_name === customerFilter;
    if (!matchesCustomer) return false;
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      q.quotation_number.toLowerCase().includes(searchLower) ||
      q.customer_name?.toLowerCase().includes(searchLower) ||
      q.building_name?.toLowerCase().includes(searchLower)
    );
  });

  const sortedQuotations = [...(filteredQuotations || [])].sort((a, b) => {
    let cmp = 0;
    switch (sortColumn) {
      case "number":
        cmp = a.quotation_number.localeCompare(b.quotation_number);
        break;
      case "customer":
        cmp = (a.customer_name || "").localeCompare(b.customer_name || "");
        break;
      case "building":
        cmp = (a.building_name || "").localeCompare(b.building_name || "");
        break;
      case "status":
        cmp = a.status.localeCompare(b.status);
        break;
      case "total":
        cmp =
          parseFloat(a.total_amount || "0") - parseFloat(b.total_amount || "0");
        break;
      case "valid_until":
        cmp = (a.valid_until || "").localeCompare(b.valid_until || "");
        break;
      case "created":
        cmp = a.created_at.localeCompare(b.created_at);
        break;
    }
    return sortDirection === "asc" ? cmp : -cmp;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(amount);
  };

  const handleDownloadPdf = async (quotationId: string) => {
    setDownloadingId(quotationId);
    try {
      await downloadQuotationPdf(quotationId);
    } catch (error) {
      console.error(error);
      toast.error("Failed to download quotation PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Quotations</h1>
            <p className="text-muted-foreground">
              Manage remediation quotations generated from building surveys
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              All Quotations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by quotation number, customer, or building..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={customerFilter} onValueChange={setCustomerFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredQuotations?.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No quotations found</p>
                <p className="text-sm">
                  Generate quotations from completed building surveys
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3 sm:hidden">
                  {sortedQuotations.map((quotation) => (
                    <div
                      key={quotation.id}
                      className="rounded-lg border bg-background p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            {quotation.quotation_number}
                          </div>
                          <div className="text-sm text-muted-foreground truncate">
                            {quotation.customer_name || "—"}
                          </div>
                          <div className="text-sm text-muted-foreground truncate">
                            {quotation.building_name || "—"}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <Badge className={statusColors[quotation.status]}>
                            {quotation.status.charAt(0).toUpperCase() +
                              quotation.status.slice(1)}
                          </Badge>
                          <div className="mt-2 text-sm font-semibold tabular-nums">
                            {formatCurrency(
                              parseFloat(quotation.total_amount || "0"),
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <div className="min-w-0 truncate">
                          Valid Until:{" "}
                          {quotation.valid_until
                            ? format(
                                new Date(quotation.valid_until),
                                "dd MMM yyyy",
                              )
                            : "—"}
                        </div>
                        <div className="shrink-0">
                          Created:{" "}
                          {format(
                            new Date(quotation.created_at),
                            "dd MMM yyyy",
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/quotations/${quotation.id}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            View
                          </Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadPdf(quotation.id)}
                          disabled={downloadingId === quotation.id}
                        >
                          {downloadingId === quotation.id ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4 mr-2" />
                          )}
                          PDF
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block w-full overflow-x-auto rounded-md border">
                  <Table className="min-w-[980px]">
                    <TableHeader>
                      <TableRow>
                        <SortableTableHead
                          column="number"
                          label="Quotation #"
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
                          column="status"
                          label="Status"
                          sortColumn={sortColumn}
                          sortDirection={sortDirection}
                          onSort={handleSort}
                        />
                        <SortableTableHead
                          column="total"
                          label="Total"
                          sortColumn={sortColumn}
                          sortDirection={sortDirection}
                          onSort={handleSort}
                          className="text-right"
                        />
                        <SortableTableHead
                          column="valid_until"
                          label="Valid Until"
                          sortColumn={sortColumn}
                          sortDirection={sortDirection}
                          onSort={handleSort}
                        />
                        <SortableTableHead
                          column="created"
                          label="Created"
                          sortColumn={sortColumn}
                          sortDirection={sortDirection}
                          onSort={handleSort}
                        />
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedQuotations.map((quotation) => (
                        <TableRow key={quotation.id}>
                          <TableCell className="font-medium">
                            {quotation.quotation_number}
                          </TableCell>
                          <TableCell>
                            {quotation.customer_name || "—"}
                          </TableCell>
                          <TableCell>
                            {quotation.building_name || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge className={statusColors[quotation.status]}>
                              {quotation.status.charAt(0).toUpperCase() +
                                quotation.status.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(
                              parseFloat(quotation.total_amount || "0"),
                            )}
                          </TableCell>
                          <TableCell>
                            {quotation.valid_until
                              ? format(
                                  new Date(quotation.valid_until),
                                  "dd MMM yyyy",
                                )
                              : "—"}
                          </TableCell>
                          <TableCell>
                            {format(
                              new Date(quotation.created_at),
                              "dd MMM yyyy",
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button variant="ghost" size="icon" asChild>
                                <Link to={`/quotations/${quotation.id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDownloadPdf(quotation.id)}
                                disabled={downloadingId === quotation.id}
                              >
                                {downloadingId === quotation.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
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
}
