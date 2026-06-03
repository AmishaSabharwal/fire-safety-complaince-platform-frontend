import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  getQuotation,
  updateQuotationStatus,
  generateWorkOrdersFromQuotation,
  downloadQuotationPdf,
  type QuotationDetail as QuotationDetailType,
  type QuotationItem,
  getQuotationPreview,
} from "@/services/quotations";
import { listWorkOrders, type WorkOrder } from "@/services/workOrders";
import { getCustomer, type CustomerDetail } from "@/services/customers";
import { getBuilding, type BuildingDetail } from "@/services/buildings";
import {
  getBuildingSurvey,
  type BuildingSurveyDetail,
} from "@/services/surveys";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  Download,
  FileText,
  Loader2,
  Mail,
  XCircle,
  Wrench,
  Eye,
  CheckCircle,
} from "lucide-react";

import { format } from "date-fns";
import { toast } from "sonner";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";

type LinkedQuotation = string | { id: string } | null;

type WorkOrderWithLinkedQuotation = WorkOrder & {
  quotation: LinkedQuotation;
};

type QuotationDetailView = QuotationDetailType & {
  customer_name?: string | null;
  building_name?: string | null;
  building_survey?: string | null;
  building?: string | null;
  discount_amount?: string | null;
};

type QuotationItemView = QuotationItem & {
  asset?: { asset_reference?: string | null } | null;
  asset_reference?: string | null;
  asset_type?: string | null;
  checklist_item?: string | null;
  component?: string | null;
  line_total?: string | null;
  rectification?: string[] | null;
  severity?: string | null;
  sor_category?: string | null;
  sor_code?: string | null;
  unit_price?: string | null;
};

type CustomerDetailView = CustomerDetail & {
  contact_email?: string | null;
};

type BuildingSurveyView = BuildingSurveyDetail & {
  building_name?: string | null;
};

type MutationError = Error & {
  data?:
    | {
        non_field_errors?: string[];
        detail?: string;
      }
    | string;
};

const getLinkedQuotationId = (quotation: LinkedQuotation) =>
  typeof quotation === "string" ? quotation : quotation?.id;

const getMutationErrorMessage = (err: unknown) => {
  const error = err as MutationError;
  const data = error?.data;
  const nonField =
    typeof data === "object" ? data?.non_field_errors : undefined;
  return (
    (Array.isArray(nonField) && nonField[0]) ||
    (typeof data === "object" ? data?.detail : undefined) ||
    (typeof data === "string" ? data : undefined) ||
    error?.message ||
    "Failed to generate work order"
  );
};

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  accepted: "bg-accent/20 text-accent-foreground",
  rejected: "bg-destructive/20 text-destructive",
  expired:
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
};

const severityColors: Record<string, string> = {
  critical: "bg-destructive/20 text-destructive",
  major:
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  minor:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

export default function QuotationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [downloading, setDownloading] = useState(false);
  const [isCustomerBuildingOpen, setIsCustomerBuildingOpen] = useState(false);
  const [isSurveyDetailsOpen, setIsSurveyDetailsOpen] = useState(false);
  const { isAdmin, isFinance, isOperations } = useAuth();
  const canManage = isAdmin || isFinance;
  const canGenerateWorkOrder = isAdmin || isOperations;

  // Check if work orders already exist for this quotation
  const { data: existingWorkOrders } = useQuery({
    queryKey: ["quotation-work-orders", id],
    queryFn: async () => {
      try {
        const orders = await listWorkOrders({ quotation: id });
        // Filter on the frontend just in case the backend API doesn't filter by 'quotation' yet
        return (orders as WorkOrderWithLinkedQuotation[]).filter(
          (wo) => getLinkedQuotationId(wo.quotation) === id,
        );
      } catch {
        return [];
      }
    },
    enabled: !!id,
  });

  const { data: quotation, isLoading } = useQuery<QuotationDetailView>({
    queryKey: ["quotation", id],
    queryFn: async () => {
      const data = await getQuotation(id!);
      return data;
    },
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      // stop polling after accepted/rejected
      if (status === "accepted" || status === "rejected") {
        return false;
      }

      return 4000; // auto-fetches every 4 seconds
    },
    refetchOnWindowFocus: true,
  });

  const { data: customer } = useQuery({
    queryKey: ["customer", quotation?.customer],
    queryFn: async () =>
      getCustomer(quotation!.customer) as Promise<CustomerDetailView>,
    enabled: !!quotation?.customer,
  });

  const { data: buildingSurvey } = useQuery({
    queryKey: ["building-survey", quotation?.building_survey],
    queryFn: async () =>
      getBuildingSurvey(
        quotation!.building_survey!,
      ) as Promise<BuildingSurveyView>,
    enabled: !!quotation?.building_survey,
  });

  const buildingId = quotation?.building || buildingSurvey?.building;

  const { data: building } = useQuery({
    queryKey: ["building", buildingId],
    queryFn: async () => getBuilding(buildingId!) as Promise<BuildingDetail>,
    enabled: !!buildingId,
  });

  const generateWorkOrdersMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("No quotation ID");
      await generateWorkOrdersFromQuotation(id);
    },
    onSuccess: async () => {
      // Invalidate all related queries
      await queryClient.invalidateQueries({
        queryKey: ["quotation-work-orders", id],
      });
      await queryClient.invalidateQueries({ queryKey: ["quotation", id] });
      await queryClient.invalidateQueries({ queryKey: ["quotations"] });
      await queryClient.invalidateQueries({ queryKey: ["work-orders"] });
      await queryClient.invalidateQueries({ queryKey: ["surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["survey"] });
      toast.success("Work order created for this quotation");
    },
    onError: (err: unknown) => {
      toast.error(getMutationErrorMessage(err));
    },
  });

  const { data: items } = useQuery<QuotationItemView[]>({
    queryKey: ["quotation-items", id],
    queryFn: async () => {
      const data = await getQuotation(id!);
      return data.items || [];
    },
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      await updateQuotationStatus(id!, newStatus);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["quotation", id] });
      await queryClient.invalidateQueries({ queryKey: ["quotations"] });
      await queryClient.invalidateQueries({
        queryKey: ["quotation-work-orders", id],
      });
      toast.success("Quotation status updated");
    },
    onError: () => {
      toast.error("Failed to update status");
    },
  });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(amount);

  if (isLoading)
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  if (!quotation)
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Quotation not found</p>
          <Button variant="link" asChild>
            <Link to="/quotations">Back to Quotations</Link>
          </Button>
        </div>
      </AppLayout>
    );

  const handlePrintPDF = async () => {
    setDownloading(true);
    try {
      await downloadQuotationPdf(id);
      setDownloading(false);
    } catch (err) {
      setDownloading(false);
      console.error(err);
    }
  };

  const handlePreviewPDF = async () => {
    try {
      const pdfUrl = await getQuotationPreview(id);
      // assuming API returns preview URL/blob URL

      window.open(pdfUrl, "_blank");
    } catch (err) {
      console.error(err);
    }
  };
  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="self-start"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {quotation.quotation_number}
              </h1>
              <Badge className={statusColors[quotation.status]}>
                {quotation.status.charAt(0).toUpperCase() +
                  quotation.status.slice(1)}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {quotation.customer_name || ""} - {quotation.building_name || ""}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
            {quotation.status === "draft" && canManage && (
              <>
                <Button
                  onClick={() => updateStatusMutation.mutate("sent")}
                  disabled={updateStatusMutation.isPending}
                  className="w-full sm:w-auto"
                >
                  {updateStatusMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 mr-2" />
                      Send mail
                    </>
                  )}
                </Button>
              </>
            )}
            {quotation.status === "sent" && canManage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="default"
                    className="w-full sm:w-auto flex items-center gap-2"
                  >
                    More Actions
                    <ChevronDown className="h-4 w-4 opacity-70" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">
                  <>
                    <DropdownMenuItem
                      onClick={() => updateStatusMutation.mutate("sent")}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Re-send
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => updateStatusMutation.mutate("accepted")}
                      className="text-green-600 focus:text-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => updateStatusMutation.mutate("rejected")}
                      className="text-red-600 focus:text-red-700"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject
                    </DropdownMenuItem>
                  </>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {quotation.status === "accepted" && canGenerateWorkOrder && (
              <Button
                variant="default"
                onClick={() => generateWorkOrdersMutation.mutate()}
                disabled={
                  generateWorkOrdersMutation.isPending ||
                  (existingWorkOrders && existingWorkOrders.length > 0)
                }
                className="w-full sm:w-auto"
              >
                <Wrench className="h-4 w-4 mr-2" />
                {existingWorkOrders && existingWorkOrders.length > 0
                  ? "Work Order Created"
                  : generateWorkOrdersMutation.isPending
                    ? "Generating..."
                    : "Generate Work Order"}
              </Button>
            )}
            {quotation.status === "rejected" && canManage && (
              <Button variant="secondary" disabled className="w-full sm:w-auto">
                <XCircle className="h-4 w-4 mr-2" />
                Rejected
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full sm:w-auto">
                  <Download className="h-4 w-4 mr-2" />
                  PDF Options
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handlePreviewPDF}>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview PDF
                </DropdownMenuItem>

                <DropdownMenuItem onClick={handlePrintPDF}>
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {downloading && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/30 backdrop-blur-md">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-md mt-3">Preparing your quotation...</p>
          </div>
        )}
        {/* Mobile: collapsible cards */}
        <div className="grid gap-4 md:hidden">
          <Collapsible
            open={isCustomerBuildingOpen}
            onOpenChange={setIsCustomerBuildingOpen}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-sm font-semibold">
                    Customer & Building
                  </CardTitle>
                </div>
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 data-[state=open]:[&>svg]:rotate-180"
                  >
                    <ChevronDown className="h-4 w-4 transition-transform" />
                  </Button>
                </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent className="pt-0">
                  <div className="grid gap-4">
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Customer
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-medium">
                          {customer?.name || quotation.customer_name || "—"}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {customer?.account_reference || "—"}
                        </div>
                        <div className="text-sm text-muted-foreground break-all">
                          {customer?.contact_email ||
                            customer?.primary_contact_email ||
                            "—"}
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Building
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-medium">
                          {building?.name ||
                            quotation.building_name ||
                            buildingSurvey?.building_name ||
                            "—"}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {building?.city || building?.postcode
                            ? [building?.city, building?.postcode]
                                .filter(Boolean)
                                .join(" ")
                            : building?.address || "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          <Collapsible
            open={isSurveyDetailsOpen}
            onOpenChange={setIsSurveyDetailsOpen}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                    <FileText className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-sm font-semibold">
                    Survey Details
                  </CardTitle>
                </div>
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 data-[state=open]:[&>svg]:rotate-180"
                  >
                    <ChevronDown className="h-4 w-4 transition-transform" />
                  </Button>
                </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent className="pt-0">
                  {quotation.building_survey ? (
                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="text-muted-foreground">Surveyor</div>
                          <div className="font-medium truncate">
                            {buildingSurvey?.surveyor_name || "—"}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="text-muted-foreground">
                            Survey Date
                          </div>
                          <div className="font-medium">
                            {buildingSurvey?.survey_date
                              ? format(
                                  new Date(buildingSurvey.survey_date),
                                  "dd MMM yyyy",
                                )
                              : "—"}
                          </div>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="text-muted-foreground">Report ID</div>
                          <div className="font-medium break-all">
                            {buildingSurvey?.id || quotation.building_survey}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="text-muted-foreground">
                            Valid Until
                          </div>
                          <div className="font-medium">
                            {quotation.valid_until
                              ? format(
                                  new Date(quotation.valid_until),
                                  "dd MMM yyyy",
                                )
                              : "—"}
                          </div>
                        </div>

                        {quotation.building_survey && (
                          <div className="pt-1">
                            <Button
                              variant="link"
                              className="p-0 h-auto font-semibold"
                              onClick={() =>
                                navigate(
                                  `/building-survey/${quotation.building_survey}/report`,
                                )
                              }
                            >
                              View Survey Report
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No linked survey</p>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </div>

        {/* Desktop: always expanded */}
        <div className="hidden gap-6 md:grid md:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                  <Building2 className="h-4 w-4" />
                </div>
                <CardTitle className="text-sm font-semibold">
                  Customer & Building
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Customer
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-medium">
                      {customer?.name || quotation.customer_name || "—"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {customer?.account_reference || "—"}
                    </div>
                    <div className="text-sm text-muted-foreground break-all">
                      {customer?.contact_email ||
                        customer?.primary_contact_email ||
                        "—"}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 sm:border-l sm:pl-6">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Building
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-medium">
                      {building?.name ||
                        quotation.building_name ||
                        buildingSurvey?.building_name ||
                        "—"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {building?.city || building?.postcode
                        ? [building?.city, building?.postcode]
                            .filter(Boolean)
                            .join(" ")
                        : building?.address || "—"}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                  <FileText className="h-4 w-4" />
                </div>
                <CardTitle className="text-sm font-semibold">
                  Survey Details
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {quotation.building_survey ? (
                <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="text-muted-foreground">Surveyor</div>
                      <div className="font-medium truncate">
                        {buildingSurvey?.surveyor_name || "—"}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="text-muted-foreground">Survey Date</div>
                      <div className="font-medium">
                        {buildingSurvey?.survey_date
                          ? format(
                              new Date(buildingSurvey.survey_date),
                              "dd MMM yyyy",
                            )
                          : "—"}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 sm:border-l sm:pl-6">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="text-muted-foreground">Survey ID</div>
                      <div className="font-medium break-all">
                        {buildingSurvey?.id || quotation.building_survey}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="text-muted-foreground">Valid Until</div>
                      <div className="font-medium">
                        {quotation.valid_until
                          ? format(
                              new Date(quotation.valid_until),
                              "dd MMM yyyy",
                            )
                          : "—"}
                      </div>
                    </div>

                    {quotation.building_survey && (
                      <div className="pt-1">
                        <Button
                          variant="link"
                          className="p-0 h-auto font-semibold"
                          onClick={() =>
                            navigate(
                              `/building-survey/${quotation.building_survey}/report`,
                            )
                          }
                        >
                          View Survey Report
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No linked survey</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quotation Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:hidden">
              {items?.map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium leading-6">
                        {item.asset_reference ||
                          item.asset_name ||
                          item.asset?.asset_reference ||
                          "—"}
                      </div>
                      {(item.asset_type ||
                        item.checklist_item ||
                        item.description) && (
                        <div className="mt-1 text-sm text-muted-foreground">
                          {item.asset_type ? (
                            <span className="font-medium text-foreground/90">
                              {item.asset_type}:{" "}
                            </span>
                          ) : null}
                          <span>{item.checklist_item || item.description}</span>
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold tabular-nums">
                        {formatCurrency(
                          parseFloat(item.total_cost || item.line_total || "0"),
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {formatCurrency(
                          parseFloat(item.unit_cost || item.unit_price || "0"),
                        )}{" "}
                        × {item.quantity || 0}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {item.sor_code && (
                      <Badge
                        variant="outline"
                        className="text-[11px] font-medium"
                      >
                        {item.sor_code}
                      </Badge>
                    )}
                    {item.severity && (
                      <Badge className={severityColors[item.severity]}>
                        {item.severity.charAt(0).toUpperCase() +
                          item.severity.slice(1)}
                      </Badge>
                    )}
                    {(item.sor_category || item.component) && (
                      <Badge variant="secondary">
                        {item.sor_category || item.component}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden sm:block w-full overflow-x-auto rounded-md border">
              <Table className="min-w-[900px]">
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
                  {items?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.asset_reference ||
                          item.asset_name ||
                          item.asset?.asset_reference ||
                          "—"}
                      </TableCell>
                      <TableCell className="space-y-2">
                        {item.sor_code && (
                          <div>
                            <Badge
                              variant="outline"
                              className="text-[11px] font-medium"
                            >
                              {item.sor_code}
                            </Badge>
                          </div>
                        )}
                        {(item.asset_type ||
                          item.checklist_item ||
                          item.description) && (
                          <div className="space-y-1">
                            {item.asset_type && (
                              <div className="text-sm font-medium">
                                {item.asset_type}
                              </div>
                            )}
                            <div className="text-sm text-muted-foreground">
                              {item.checklist_item || item.description}
                            </div>
                          </div>
                        )}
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
                            {item.severity.charAt(0).toUpperCase() +
                              item.severity.slice(1)}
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

            <div className="mt-6 flex justify-start sm:justify-end">
              <div className="w-full sm:w-72 space-y-2">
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

        {(quotation.notes || quotation.terms_and_conditions) && (
          <Card>
            <CardHeader>
              <CardTitle>Notes & Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {quotation.notes && (
                <div>
                  <h4 className="font-medium mb-1">Notes</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">
                    {quotation.notes}
                  </p>
                </div>
              )}
              {quotation.terms_and_conditions && (
                <div>
                  <h4 className="font-medium mb-1">Terms & Conditions</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">
                    {quotation.terms_and_conditions}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
