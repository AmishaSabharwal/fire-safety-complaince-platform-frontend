import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import { createBuildingSurvey } from "@/services/surveys";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { format as formatDate } from "date-fns";
import {
  Building2,
  MapPin,
  Layers,
  Package,
  Search,
  ChevronRight,
  Users,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { AssignSurveyorDialog } from "@/components/surveys/AssignSurveyorDialog";

type CustomerWithBuildings = {
  id: string;
  name: string;
  buildingCount: number;
};

type BuildingWithDetails = {
  id: string;
  name: string;
  address: string;
  total_floors: number | null;
  customer_id: string;
  customers: { name: string } | null;
  floors: { id: string }[];
  totalAssets: number;
};

export default function BuildingSurvey() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerWithBuildings | null>(null);
  const [selectedBuilding, setSelectedBuilding] =
    useState<BuildingWithDetails | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: customers, isLoading: loadingCustomers } = useQuery({
    queryKey: ["customers-with-building-count"],
    queryFn: async () => {
      const customersData = await listCustomers();
      return customersData.map((customer) => ({
        id: customer.id,
        name: customer.name,
        buildingCount: customer.building_count || 0,
      }));
    },
  });

  const { data: buildings, isLoading: loadingBuildings } = useQuery({
    queryKey: ["buildings-for-customer", selectedCustomer?.id],
    enabled: !!selectedCustomer,
    queryFn: async () => {
      const buildingsData = await listBuildings({
        customer: selectedCustomer!.id,
      });

      const buildingsWithCounts = await Promise.all(
        buildingsData.map(async (building) => {
          const floorsList = await listFloors({ building: building.id });
          const assetsList = await listAssets({ building: building.id });

          return {
            ...building,
            customer_id: building.customer,
            customers:
              building.customers ||
              (building.customer_name
                ? { name: building.customer_name }
                : null),
            floors: floorsList,
            totalAssets: assetsList.length,
          };
        }),
      );
      return buildingsWithCounts;
    },
  });

  const createSurveyMutation = useMutation({
    mutationFn: async ({
      buildingId,
      surveyorId,
      surveyDate,
    }: {
      buildingId: string;
      surveyorId: string;
      surveyDate: Date;
    }) => {
      return createBuildingSurvey({
        building: buildingId,
        surveyor_id: surveyorId,
        // Keep selected calendar date in local time (avoid UTC day-shift from toISOString()).
        survey_date: formatDate(surveyDate, "yyyy-MM-dd"),
        status: "in_progress",
      });
    },
    onSuccess: async (data) => {
      // Invalidate all related queries when survey is created
      await queryClient.invalidateQueries({ queryKey: ["building-surveys"] });
      await queryClient.invalidateQueries({
        queryKey: ["building-surveys-list"],
      });
      await queryClient.invalidateQueries({ queryKey: ["surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["all-users"] });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: ["buildings"] });
      await queryClient.invalidateQueries({ queryKey: ["building-detail"] });
      toast.success("Building survey started");
      setDialogOpen(false);
      setSelectedBuilding(null);
      navigate(`/building-survey/${data.id}`);
    },
    onError: (error) => {
      toast.error("Failed to start survey: " + error.message);
    },
  });

  const handleCustomerClick = (customer: CustomerWithBuildings) => {
    setSelectedCustomer(customer);
    setSearchTerm("");
  };
  const handleBuildingClick = (building: BuildingWithDetails) => {
    setSelectedBuilding(building);
    setDialogOpen(true);
  };
  const handleConfirmSurveyor = (surveyorId: string, surveyDate: Date) => {
    if (selectedBuilding)
      createSurveyMutation.mutate({
        buildingId: selectedBuilding.id,
        surveyorId,
        surveyDate,
      });
  };
  const handleBack = () => {
    setSelectedCustomer(null);
    setSearchTerm("");
  };

  const filteredCustomers = customers?.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const filteredBuildings = buildings?.filter(
    (b) =>
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.address.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const isLoading = selectedCustomer ? loadingBuildings : loadingCustomers;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Start Building Survey
          </h1>
          <p className="text-muted-foreground">
            {selectedCustomer
              ? `Select a building from ${selectedCustomer.name} to begin the inspection`
              : "Select a customer to view their buildings"}
          </p>
        </div>

        {selectedCustomer && (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Customers
            </Button>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium">{selectedCustomer.name}</span>
          </div>
        )}

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={
              selectedCustomer ? "Search buildings..." : "Search customers..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2 mt-2" />
                </CardHeader>
                <CardContent>
                  <div className="h-4 bg-muted rounded w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !selectedCustomer ? (
          filteredCustomers?.length === 0 ? (
            <Card className="p-8 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No customers found</h3>
              <p className="text-muted-foreground">
                {searchTerm
                  ? "Try a different search term"
                  : "No customers have been added yet"}
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCustomers?.map((customer) => (
                <Card
                  key={customer.id}
                  className="group hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleCustomerClick(customer)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">
                            {customer.name}
                          </CardTitle>
                          <CardDescription>
                            {customer.buildingCount} building
                            {customer.buildingCount !== 1 ? "s" : ""}
                          </CardDescription>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )
        ) : filteredBuildings?.length === 0 ? (
          <Card className="p-8 text-center">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No buildings found</h3>
            <p className="text-muted-foreground">
              {searchTerm
                ? "Try a different search term"
                : "This customer has no buildings yet"}
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredBuildings?.map((building) => (
              <Card
                key={building.id}
                className="group hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => handleBuildingClick(building)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{building.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {building.address}
                      </CardDescription>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Layers className="h-4 w-4" />
                      <span>{building.floors.length} floors</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Package className="h-4 w-4" />
                      <span>{building.totalAssets} assets</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AssignSurveyorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        buildingName={selectedBuilding?.name || ""}
        onConfirm={handleConfirmSurveyor}
        isLoading={createSurveyMutation.isPending}
      />
    </AppLayout>
  );
}
