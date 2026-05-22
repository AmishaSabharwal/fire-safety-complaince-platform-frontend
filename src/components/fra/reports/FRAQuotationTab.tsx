import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Building2, FileText, Loader2, Mail, XCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  getQuotation,
  updateQuotationStatus,
  downloadQuotationPdf,
} from "@/services/quotations";
import { getBuildingSurvey } from "@/services/surveys";

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-100 text-blue-800",
  accepted: "bg-accent/20 text-accent-foreground",
  rejected: "bg-destructive/20 text-destructive",
  expired: "bg-orange-100 text-orange-800",
};

const severityColors: Record<string, string> = {
  critical: "bg-destructive/20 text-destructive",
  major: "bg-orange-100 text-orange-800",
  minor: "bg-yellow-100 text-yellow-800",
};

export function FRAQuotationTab({ quotationId }: { quotationId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [downloading, setDownloading] = useState(false);

  const { data: quotation, isLoading } = useQuery<any>({
    queryKey: ["quotation", quotationId],
    queryFn: () => getQuotation(quotationId),
    enabled: !!quotationId,
  });

  const { data: buildingSurvey } = useQuery({
    queryKey: ["building-survey", quotation?.building_survey],
    queryFn: () => getBuildingSurvey(quotation.building_survey),
    enabled: !!quotation?.building_survey,
  });

  const updateStatusMutation = useMutation({
    mutationFn: (newStatus: string) =>
      updateQuotationStatus(quotationId, newStatus),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["quotation", quotationId],
      });
      toast.success("Quotation status updated");
    },
    onError: () => toast.error("Failed to update status"),
  });

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadQuotationPdf(quotationId);
    } finally {
      setDownloading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(amount);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!quotation)
    return (
      <div className="text-center py-12 text-muted-foreground">
        Quotation not found.
      </div>
    );

  const items = (quotation.items || []) as any[];

  const groupKeyForItem = (item: any) => {
    const defectId = String(item?.defect_id || "").trim();
    const checklistItem = String(item?.checklist_item || "").trim();
    const assetId = String(item?.asset || item?.asset_id || "").trim();
    if (defectId) return `${assetId}::${defectId}`;
    if (checklistItem) return `${assetId}::${checklistItem}`;
    return String(item?.id || "");
  };

  // Preserve API order and group adjacent rows that belong to the same defect.
  const grouped = items.reduce((acc: any[], item: any) => {
    const key = groupKeyForItem(item);
    const prev = acc.length ? acc[acc.length - 1] : null;
    if (prev && prev.key === key) {
      prev.items.push(item);
      return acc;
    }
    acc.push({ key, items: [item] });
    return acc;
  }, []);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight">
              {quotation.quotation_number}
            </h2>
            <Badge className={statusColors[quotation.status]}>
              {quotation.status.charAt(0).toUpperCase() +
                quotation.status.slice(1)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {quotation.customer_name || ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quotation.status === "draft" && (
            <Button
              size="sm"
              onClick={() => updateStatusMutation.mutate("sent")}
              disabled={updateStatusMutation.isPending}
            >
              <Mail className="h-4 w-4 mr-1.5" />
              {updateStatusMutation.isPending ? "Sending..." : "Send"}
            </Button>
          )}
          {quotation.status === "rejected" && (
            <Button variant="secondary" size="sm" disabled>
              <XCircle className="h-4 w-4 mr-1.5" />
              Rejected
            </Button>
          )}
          <Button size="sm" onClick={handleDownload} disabled={downloading}>
            {downloading ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <FileText className="h-4 w-4 mr-1.5" />
            )}
            Download PDF
          </Button>
        </div>
      </div>

      {/* ── Customer & Survey Details ── */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <CardTitle className="text-sm">Customer & Building</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Customer
              </div>
              <div className="text-sm font-medium">
                {quotation.customer_name || "—"}
              </div>
            </div>
            <Separator />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Building
              </div>
              <div className="text-sm font-medium">
                {quotation.building_name || "—"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                <FileText className="h-4 w-4 text-primary" />
              </div>
              <CardTitle className="text-sm">Survey Details</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {quotation.building_survey ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Surveyor</span>
                  <span className="font-medium">
                    {(buildingSurvey as any)?.surveyor_name || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Survey Date</span>
                  <span className="font-medium">
                    {(buildingSurvey as any)?.survey_date
                      ? format(
                          new Date((buildingSurvey as any).survey_date),
                          "dd MMM yyyy",
                        )
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valid Until</span>
                  <span className="font-medium">
                    {quotation.valid_until
                      ? format(new Date(quotation.valid_until), "dd MMM yyyy")
                      : "—"}
                  </span>
                </div>
                <Button
                  variant="link"
                  className="p-0 h-auto font-semibold text-xs"
                  onClick={() =>
                    navigate(
                      `/building-survey/${quotation.building_survey}/report`,
                    )
                  }
                >
                  View Survey Report →
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No linked survey</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Quotation Items ── */}
      <Card>
        <CardHeader>
          <CardTitle>Quotation Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto rounded-md border">
            <Table className="min-w-[800px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Asset</TableHead>
                  <TableHead>SOR / Description</TableHead>
                  <TableHead>Component</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.asset_reference || item.asset_name || "—"}
                    </TableCell>
                    <TableCell className="space-y-1">
                      {item.sor_code && (
                        <Badge variant="outline" className="text-[11px]">
                          {item.sor_code}
                        </Badge>
                      )}
                      {item.asset_type && (
                        <div className="text-sm font-medium">
                          {item.asset_type}
                        </div>
                      )}
                      <div className="text-sm text-muted-foreground">
                        {item.checklist_item || item.description}
                      </div>
                      {Array.isArray(item.rectification) &&
                        item.rectification.length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            <div className="font-medium text-[11px] text-foreground/80">
                              RECTIFICATION ACTIONS:
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {item.rectification.map(
                                (r: string, idx: number) => (
                                  <li key={idx}>{r}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}
                    </TableCell>
                    <TableCell>
                      {item.sor_category || item.component || "—"}
                    </TableCell>
                    <TableCell>
                      {item.severity ? (
                        <Badge className={severityColors[item.severity]}>
                          {item.severity}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(
                        parseFloat(item.unit_cost || item.unit_price || "0"),
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(
                        parseFloat(item.total_cost || item.line_total || "0"),
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex justify-end">
            <div className="w-72 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>
                  {formatCurrency(parseFloat(quotation.subtotal || "0"))}
                </span>
              </div>
              {parseFloat(quotation.discount_percentage || "0") > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Discount ({quotation.discount_percentage}%)
                  </span>
                  <span className="text-destructive">
                    -
                    {formatCurrency(
                      parseFloat(quotation.discount_amount || "0"),
                    )}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax</span>
                <span>
                  {formatCurrency(parseFloat(quotation.tax_amount || "0"))}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between font-medium text-lg">
                <span>Total</span>
                <span>
                  {formatCurrency(parseFloat(quotation.total_amount || "0"))}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
