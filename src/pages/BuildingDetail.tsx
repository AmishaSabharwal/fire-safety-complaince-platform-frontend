import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { getBuilding, deleteBuilding } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import {
  ArrowLeft,
  Edit,
  Mail,
  Phone,
  MapPin,
  Loader2,
  Trash2,
  ClipboardCheck,
  FileText,
  Wrench,
  Layers,
  Box,
} from "lucide-react";
import { FloorsList } from "@/components/floors/FloorsList";
import { BuildingComplianceCard } from "@/components/buildings/BuildingComplianceCard";
import { BuildingSurveysTab } from "@/components/buildings/BuildingSurveysTab";
import { BuildingQuotationsTab } from "@/components/buildings/BuildingQuotationsTab";
import { BuildingWorkOrdersTab } from "@/components/buildings/BuildingWorkOrdersTab";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const BuildingDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  const {
    data: building,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["building", id],
    queryFn: () => getBuilding(id!),
    enabled: !!id,
  });

  const { data: floors } = useQuery({
    queryKey: ["building-floors", id],
    queryFn: () => listFloors({ building: id }),
    enabled: !!id,
  });

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteBuilding(id);
      toast({ title: "Building deleted" });
      queryClient.invalidateQueries({ queryKey: ["customer-buildings"] });
      navigate(
        building?.customer ? `/customers/${building?.customer}` : "/buildings",
      );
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
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!building) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Building not found</p>
          <Button variant="link" onClick={() => navigate("/buildings")}>
            Back to buildings
          </Button>
        </div>
      </AppLayout>
    );
  }

  const customerName = building?.customers?.name || building?.customer_name;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-muted-foreground">
          <button
            onClick={() => navigate("/customers")}
            className="hover:underline"
          >
            Customers
          </button>
          <span>/</span>
          <button
            onClick={() => navigate(`/customers/${building?.customer}`)}
            className="hover:underline"
          >
            {customerName || "Customer"}
          </button>
          <span>/</span>
          <span className="text-foreground font-medium break-words">
            {building?.name}
          </span>
        </nav>

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/customers/${building?.customer}`)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            {/* Mobile actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 sm:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/buildings/${id}/twin`)}
              >
                <Box className="mr-2 h-4 w-4" />
                Digital Twin
              </Button>
              {canAddCustomer && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/buildings/${id}/edit`)}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              )}
              {canAddCustomer && (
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
                      <AlertDialogTitle>Delete Building</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete {building?.name} and all
                        associated floors, doors, and surveys. This action
                        cannot be undone.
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
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold break-words">{building?.name}</h1>
            <p className="text-muted-foreground break-words">{customerName}</p>
          </div>

          {/* Desktop/tablet actions */}
          <div className="hidden items-center gap-2 sm:flex">
            <Button
              variant="outline"
              onClick={() => navigate(`/buildings/${id}/twin`)}
            >
              <Box className="mr-2 h-4 w-4" />
              Digital Twin
            </Button>
            {canAddCustomer && (
              <Button
                variant="outline"
                onClick={() => navigate(`/buildings/${id}/edit`)}
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            )}
            {canAddCustomer && (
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
                    <AlertDialogTitle>Delete Building</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete {building?.name} and all
                      associated floors, doors, and surveys. This action cannot
                      be undone.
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
            )}
          </div>
        </div>

        {/* Info + Compliance Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Building Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4 mt-0.5" />
                <span className="break-words">{building?.address}</span>
              </div>
              {building?.reference_code && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Reference</span>
                  <span>{building?.reference_code}</span>
                </div>
              )}
              {building?.building_type && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span>{building?.building_type}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Floors</span>
                <span>{building?.total_floors}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Responsible Person
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-center sm:text-left">
              {building?.responsible_person_name && (
                <p className="font-medium">
                  {building?.responsible_person_name}
                </p>
              )}
              {building?.responsible_person_email && (
                <div className="flex items-center justify-center gap-2 text-muted-foreground min-w-0 sm:justify-start">
                  <Mail className="h-4 w-4" />
                  <a
                    href={`mailto:${building?.responsible_person_email}`}
                    className="hover:underline break-all"
                  >
                    {building?.responsible_person_email}
                  </a>
                </div>
              )}
              {building?.responsible_person_phone && (
                <div className="flex items-center justify-center gap-2 text-muted-foreground sm:justify-start">
                  <Phone className="h-4 w-4" />
                  <a
                    href={`tel:${building?.responsible_person_phone}`}
                    className="hover:underline"
                  >
                    {building?.responsible_person_phone}
                  </a>
                </div>
              )}
              {!building?.responsible_person_name &&
                !building?.responsible_person_email && (
                  <p className="text-muted-foreground">No contact assigned</p>
                )}
            </CardContent>
          </Card>

          <BuildingComplianceCard buildingId={building?.id} />
        </div>

        {/* Access & Notes (collapsed into smaller section) */}
        {(building?.access_instructions || building?.notes) && (
          <Card>
            <CardContent className="pt-6 grid gap-4 md:grid-cols-2">
              {building?.access_instructions && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Access Instructions
                  </p>
                  <p className="text-sm">{building?.access_instructions}</p>
                </div>
              )}
              {building?.notes && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Notes
                  </p>
                  <p className="text-sm">{building?.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="floors">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="floors">
              <Layers className="mr-2 h-4 w-4" />
              Floors ({floors?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="surveys">
              <ClipboardCheck className="mr-2 h-4 w-4" />
              Surveys
            </TabsTrigger>
            <TabsTrigger value="quotations">
              <FileText className="mr-2 h-4 w-4" />
              Quotations
            </TabsTrigger>
            <TabsTrigger value="work-orders">
              <Wrench className="mr-2 h-4 w-4" />
              Work Orders
            </TabsTrigger>
          </TabsList>
          <TabsContent value="floors" className="mt-4">
            <FloorsList buildingId={building?.id} floors={floors || []} />
          </TabsContent>
          <TabsContent value="surveys" className="mt-4">
            <BuildingSurveysTab buildingId={building?.id} />
          </TabsContent>
          <TabsContent value="quotations" className="mt-4">
            <BuildingQuotationsTab buildingId={building?.id} />
          </TabsContent>
          <TabsContent value="work-orders" className="mt-4">
            <BuildingWorkOrdersTab buildingId={building?.id} />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default BuildingDetail;
