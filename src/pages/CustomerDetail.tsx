import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  Building2,
  ClipboardCheck,
  FileText,
  History,
  Edit,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Globe,
  CreditCard,
  CalendarDays,
} from "lucide-react";
import { getCustomer, deleteCustomer } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { BuildingsList } from "@/components/buildings/BuildingsList";
import { CustomerStatsCards } from "@/components/customers/CustomerStatsCards";
import { CustomerSurveysTab } from "@/components/customers/CustomerSurveysTab";
import { CustomerQuotationsTab } from "@/components/customers/CustomerQuotationsTab";
import { CustomerActivityTab } from "@/components/customers/CustomerActivityTab";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays, parseISO } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

const CustomerDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  const { data: customer, isLoading } = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => {
      return await getCustomer(id!);
    },
    enabled: !!id,
  });

  const { data: buildings } = useQuery({
    queryKey: ["customer-buildings", id],
    queryFn: async () => {
      return await listBuildings({ customer: id, ordering: "name" });
    },
    enabled: !!id,
  });

  const buildingIds = buildings?.map((b) => b.id) || [];

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteCustomer(id);
      toast({ title: "Customer deleted" });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      navigate("/customers");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </AppLayout>
    );
  }

  if (!customer) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Customer not found</p>
          <Button variant="link" onClick={() => navigate("/customers")}>
            Back to customers
          </Button>
        </div>
      </AppLayout>
    );
  }

  const c = customer as any;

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

  const contractEndDays = c?.contract_end_date
    ? differenceInDays(parseISO(c?.contract_end_date), new Date())
    : null;

  const hasContactInfo =
    customer?.primary_contact_name ||
    customer?.primary_contact_email ||
    customer?.primary_contact_phone;
  const hasSecondaryContact =
    c?.secondary_contact_name || c?.secondary_contact_email;
  const hasFinancialInfo =
    c?.payment_terms ||
    c?.credit_limit ||
    c?.invoice_email ||
    c?.vat_number ||
    c?.purchase_order_required;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/customers")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            {/* Mobile actions */}
            {canAddCustomer && (
              <div className="flex flex-wrap items-center justify-end gap-2 sm:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/customers/${id}/edit`)}
                >
                  <Edit className="mr-2 h-4 w-4" /> Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Customer</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete {customer?.name} and all
                        associated data. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        disabled={deleting}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {deleting ? "Deleting..." : "Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              {/* Logo */}
              {customer?.company_logo && (
                <img
                  src={
                    typeof customer?.company_logo === "string"
                      ? customer?.company_logo
                      : URL.createObjectURL(customer?.company_logo)
                  }
                  alt={customer?.name}
                  className="h-10 w-24 rounded-md object-contain bg-white"
                />
              )}

              {/* Name + badges */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold break-words">
                    {customer?.name}
                  </h1>
                  <Badge
                    variant={getStatusVariant(customer?.contract_status)}
                    className="capitalize"
                  >
                    {customer?.contract_status}
                  </Badge>
                  {c?.industry_sector && (
                    <Badge variant="outline">{c?.industry_sector}</Badge>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {customer?.account_reference && (
                    <span>Ref: {customer?.account_reference}</span>
                  )}
                  {c?.company_reg_number && (
                    <span>• Co. #{c?.company_reg_number}</span>
                  )}
                  {c?.website && (
                    <a
                      href={c?.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 hover:underline"
                    >
                      <Globe className="h-3 w-3" /> Website
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Desktop/tablet actions */}
          {canAddCustomer && (
            <div className="hidden items-center gap-2 sm:flex">
              <Button
                variant="outline"
                onClick={() => navigate(`/customers/${id}/edit`)}
              >
                <Edit className="mr-2 h-4 w-4" /> Edit
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Customer</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete {customer?.name} and all
                      associated data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={deleting}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deleting ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <CustomerStatsCards
          customerId={customer?.id}
          buildingIds={buildingIds}
        />

        {/* Info Cards - 4 column grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* Contact Details */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {hasContactInfo ? (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    Primary
                  </p>
                  {customer?.primary_contact_name && (
                    <p className="font-medium">
                      {customer?.primary_contact_name}
                    </p>
                  )}
                  {customer?.primary_contact_email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      <a
                        href={`mailto:${customer?.primary_contact_email}`}
                        className="hover:underline text-xs"
                      >
                        {customer?.primary_contact_email}
                      </a>
                    </div>
                  )}
                  {customer?.primary_contact_phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      <a
                        href={`tel:${customer?.primary_contact_phone}`}
                        className="hover:underline text-xs"
                      >
                        {customer?.primary_contact_phone}
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs">
                  No primary contact set
                </p>
              )}
              {hasSecondaryContact && (
                <div className="space-y-1 pt-2 border-t">
                  <p className="text-xs font-medium text-muted-foreground">
                    Secondary
                  </p>
                  {c?.secondary_contact_name && (
                    <p className="font-medium">{c?.secondary_contact_name}</p>
                  )}
                  {c?.secondary_contact_email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      <span className="text-xs">
                        {c?.secondary_contact_email}
                      </span>
                    </div>
                  )}
                  {c?.secondary_contact_phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      <span className="text-xs">
                        {c?.secondary_contact_phone}
                      </span>
                    </div>
                  )}
                </div>
              )}
              {c?.billing_address && (
                <div className="flex items-start gap-2 text-muted-foreground pt-2 border-t">
                  <MapPin className="h-3 w-3 mt-0.5" />
                  <span className="text-xs">{c?.billing_address}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Financial & Billing */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CreditCard className="h-4 w-4" /> Financial & Billing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {hasFinancialInfo ? (
                <>
                  {c?.vat_number && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground text-xs">
                        VAT Number
                      </span>
                      <span className="text-xs font-medium">
                        {c?.vat_number}
                      </span>
                    </div>
                  )}
                  {c?.payment_terms && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground text-xs">
                        Payment Terms
                      </span>
                      <span className="text-xs font-medium">
                        {c?.payment_terms}
                      </span>
                    </div>
                  )}
                  {c?.credit_limit && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground text-xs">
                        Credit Limit
                      </span>
                      <span className="text-xs font-medium">
                        £{Number(c?.credit_limit).toLocaleString("en-GB")}
                      </span>
                    </div>
                  )}
                  {c?.invoice_email && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground text-xs">
                        Invoice Email
                      </span>
                      <span className="text-xs font-medium truncate ml-2">
                        {c?.invoice_email}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground text-xs">
                      PO Required
                    </span>
                    <Badge
                      variant={
                        c?.purchase_order_required ? "default" : "outline"
                      }
                      className="text-xs h-5"
                    >
                      {c?.purchase_order_required ? "Yes" : "No"}
                    </Badge>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground text-xs">
                  No financial info set
                </p>
              )}
            </CardContent>
          </Card>

          {/* Contract & Service */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CalendarDays className="h-4 w-4" /> Contract & Service
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground text-xs">
                  Service Tier
                </span>
                {customer?.service_tier ? (
                  <Badge variant="secondary" className="text-xs h-5">
                    {customer?.service_tier}
                  </Badge>
                ) : (
                  <span className="text-xs">-</span>
                )}
              </div>
              {c?.contract_start_date && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground text-xs">
                    Start Date
                  </span>
                  <span className="text-xs">
                    {format(parseISO(c?.contract_start_date), "dd MMM yyyy")}
                  </span>
                </div>
              )}
              {c?.contract_end_date && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground text-xs">
                    End Date
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs">
                      {format(parseISO(c?.contract_end_date), "dd MMM yyyy")}
                    </span>
                    {contractEndDays !== null &&
                      contractEndDays <= 30 &&
                      contractEndDays >= 0 && (
                        <Badge
                          variant="destructive"
                          className="text-[10px] h-4"
                        >
                          {contractEndDays}d left
                        </Badge>
                      )}
                    {contractEndDays !== null && contractEndDays < 0 && (
                      <Badge variant="destructive" className="text-[10px] h-4">
                        Expired
                      </Badge>
                    )}
                  </div>
                </div>
              )}
              {c?.contract_value && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground text-xs">
                    Annual Value
                  </span>
                  <span className="text-xs font-medium">
                    £{Number(c?.contract_value).toLocaleString("en-GB")}
                  </span>
                </div>
              )}
              {c?.renewal_type && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground text-xs">Renewal</span>
                  <span className="text-xs capitalize">
                    {c?.renewal_type.replace("_", "-")}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {customer?.notes || "No notes"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="buildings">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="buildings">
              <Building2 className="mr-2 h-4 w-4" />
              Buildings ({buildings?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="surveys">
              <ClipboardCheck className="mr-2 h-4 w-4" />
              Surveys
            </TabsTrigger>
            <TabsTrigger value="quotations">
              <FileText className="mr-2 h-4 w-4" />
              Quotations
            </TabsTrigger>
            <TabsTrigger value="activity">
              <History className="mr-2 h-4 w-4" />
              Activity
            </TabsTrigger>
          </TabsList>
          <TabsContent value="buildings" className="mt-4">
            <BuildingsList
              customerId={customer?.id}
              buildings={buildings || []}
            />
          </TabsContent>
          <TabsContent value="surveys" className="mt-4">
            <CustomerSurveysTab buildingIds={buildingIds} />
          </TabsContent>
          <TabsContent value="quotations" className="mt-4">
            <CustomerQuotationsTab customerId={customer?.id} />
          </TabsContent>
          <TabsContent value="activity" className="mt-4">
            <CustomerActivityTab
              customerId={customer?.id}
              buildingIds={buildingIds}
            />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default CustomerDetail;
