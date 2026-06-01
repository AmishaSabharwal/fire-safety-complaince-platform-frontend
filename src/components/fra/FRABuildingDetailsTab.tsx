import { useQuery } from "@tanstack/react-query";
import { getCustomer } from "@/services/customers";
import { getBuilding } from "@/services/buildings";
import { listAssets } from "@/services/assets";
import { listFloors } from "@/services/floors";
import { FRA } from "@/services/fra";
import {
  Loader2,
  MapPin,
  Phone,
  Mail,
  Building2,
  User,
  Globe,
  Hash,
  Package,
  DoorOpen,
  Bell,
  Flame,
  Lightbulb,
  Droplets,
  Briefcase,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

const getAssetIcon = (type: string) => {
  switch (type) {
    case "fire_door":
      return DoorOpen;
    case "fire_alarm":
    case "smoke_detector":
      return Bell;
    case "fire_extinguisher":
      return Flame;
    case "emergency_lighting":
      return Lightbulb;
    case "sprinkler":
      return Droplets;
    default:
      return Package;
  }
};

export const FRABuildingDetailsTab = ({ fra }: { fra: FRA }) => {
  const { data: customer, isLoading: isCustomerLoading } = useQuery({
    queryKey: ["customer", fra.customer],
    queryFn: () => getCustomer(fra.customer!),
    enabled: !!fra.customer,
  });

  const { data: building, isLoading: isBuildingLoading } = useQuery({
    queryKey: ["building", fra.building],
    queryFn: () => getBuilding(fra.building!),
    enabled: !!fra.building,
  });

  const { data: allAssets, isLoading: isAssetsLoading } = useQuery({
    queryKey: ["assets", fra.building],
    queryFn: () => listAssets({ building: fra.building }),
    enabled: !!fra.building,
  });

  const { data: floors, isLoading: isFloorsLoading } = useQuery({
    queryKey: ["floors", fra.building],
    queryFn: () => listFloors({ building: fra.building }),
    enabled: !!fra.building,
  });

  const isLoading =
    isCustomerLoading ||
    isBuildingLoading ||
    isAssetsLoading ||
    isFloorsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const assetsScope = fra.assets_scope || [];
  const selectedAssetIds = new Set(assetsScope.map((a: any) => a.asset));
  const selectedAssets =
    allAssets?.filter((a: any) => selectedAssetIds.has(a.id)) || [];

  // Group assets by floor
  const groupedAssets = selectedAssets.reduce((acc: any, asset: any) => {
    const floorName = asset.floor_name || "Unassigned Floor";
    if (!acc[floorName]) acc[floorName] = [];
    acc[floorName].push(asset);
    return acc;
  }, {});

  const fullAddress = [
    customer?.billing_address,
    customer?.city,
    customer?.postcode,
  ]
    .filter(Boolean)
    .join(", ");
  const buildingAddress = [
    building?.address,
    building?.city,
    building?.postcode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-8">
      {/* Customer and Building Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Details Card */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 pb-4 border-b">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary" />
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-primary">
                Contact Details
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Name
              </span>
              <span className="font-bold col-span-2">
                {customer?.name || fra.customer_name || "—"}
              </span>
            </div>

            {customer?.account_reference && (
              <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
                <span className="text-muted-foreground font-medium col-span-1">
                  Account Reference
                </span>
                <span className="font-semibold col-span-2">
                  {customer.account_reference}
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Primary Contact
              </span>
              <span className="font-semibold col-span-2 flex items-center gap-2">
                <User className="h-3 w-3 text-muted-foreground" />
                {customer?.primary_contact_name || "—"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Email
              </span>
              <span className="font-semibold col-span-2 flex items-center gap-2">
                <Mail className="h-3 w-3 text-muted-foreground" />
                {customer?.primary_contact_email || "—"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Phone
              </span>
              <span className="font-semibold col-span-2 flex items-center gap-2">
                <Phone className="h-3 w-3 text-muted-foreground" />
                {customer?.primary_contact_phone || "—"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground font-medium col-span-1">
                Address
              </span>
              <span className="font-semibold col-span-2 flex items-start gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <span>{fullAddress || "—"}</span>
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Building Details Card */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 pb-4 border-b">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-primary">
                Building
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Name
              </span>
              <span className="font-bold col-span-2">
                {building?.name || fra.building_name || "—"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Address
              </span>
              <span className="font-semibold col-span-2 flex items-start gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <span>{buildingAddress || fra.site_address || "—"}</span>
              </span>
            </div>

            {building?.building_type && (
              <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
                <span className="text-muted-foreground font-medium col-span-1">
                  Type
                </span>
                <span className="font-semibold col-span-2 capitalize">
                  {building.building_type.replace(/_/g, " ")}
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 border-b border-muted pb-3">
              <span className="text-muted-foreground font-medium col-span-1">
                Total Floors
              </span>
              <span className="font-semibold col-span-2">
                {building?.total_floors ?? "—"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground font-medium col-span-1">
                Responsible Person
              </span>
              <span className="font-semibold col-span-2 flex flex-col gap-1">
                <span>{building?.responsible_person_name || "—"}</span>
                {building?.responsible_person_phone && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Phone className="h-3 w-3" />{" "}
                    {building.responsible_person_phone}
                  </span>
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Asset Report Style Section with Accordion */}
      <div className="space-y-6 pt-6 border-t-2 border-muted">
        <div className="flex items-center gap-3 pb-2">
          <Package className="h-6 w-6 text-primary" />
          <h3 className="text-xl font-bold tracking-tight">
            Assets Scope ({selectedAssets.length})
          </h3>
        </div>

        {Object.keys(groupedAssets).length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border shadow-sm">
            <Package className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">
              No assets selected for this project.
            </p>
          </div>
        ) : (
          <div className="bg-white border rounded-lg overflow-hidden shadow-sm p-4">
            <Accordion
              type="multiple"
              defaultValue={Object.keys(groupedAssets)}
              className="w-full space-y-4"
            >
              {Object.entries(groupedAssets).map(
                ([floorName, floorAssets]: [string, any]) => {
                  const floorObj = (floors as any[])?.find(
                    (f: any) => f.name === floorName,
                  );
                  return (
                    <AccordionItem
                      key={floorName}
                      value={floorName}
                      className="border border-border rounded-lg px-0 bg-transparent shadow-none border-0"
                    >
                      <AccordionTrigger className="hover:no-underline py-2 px-2 hover:bg-muted/50 rounded-md transition-colors">
                        <div className="flex items-center gap-2 text-left">
                          <p className="font-bold text-foreground text-base capitalize">
                            {floorName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            ({floorAssets.length} assets)
                          </p>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-4 pb-6 px-1">
                        {/* Floor Details Card */}
                        {floorObj && (
                          <div className="mb-4 p-4 md:p-6 border rounded-lg bg-muted/10">
                            <div className="flex flex-col md:flex-row gap-8 items-center">
                              <div className="shrink-0">
                                {floorObj.floor_plan_url ? (
                                  <div className="h-40 w-60 border border-border rounded-md overflow-hidden bg-white shadow-sm">
                                    <img
                                      src={floorObj.floor_plan_url}
                                      alt={floorObj.name}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                ) : (
                                  <div className="h-40 w-60 border border-dashed border-border rounded-md flex flex-col items-center justify-center text-muted-foreground bg-white">
                                    <MapPin className="h-10 w-10 opacity-40 mb-2" />
                                    <span className="text-sm font-medium opacity-60">
                                      No Floor Plan
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-y-4 text-sm w-full">
                                <div className="space-y-1">
                                  <p className="text-muted-foreground text-xs font-medium">
                                    Floor Name
                                  </p>
                                  <p className="font-bold">{floorObj.name}</p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-muted-foreground text-xs font-medium">
                                    Floor Number
                                  </p>
                                  <p className="font-bold">
                                    {floorObj.floor_number ?? "—"}
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-muted-foreground text-xs font-medium">
                                    Block
                                  </p>
                                  <p className="font-bold">
                                    {floorObj.block || "—"}
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-muted-foreground text-xs font-medium">
                                    Zone
                                  </p>
                                  <p className="font-bold">
                                    {floorObj.zone || "—"}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Inner Accordion for Assets */}
                        <Accordion type="multiple" className="w-full space-y-2">
                          {floorAssets.map((asset: any, index: number) => (
                            <AccordionItem
                              key={asset.id}
                              value={asset.id}
                              className="border border-border rounded-lg overflow-hidden bg-white shadow-sm"
                            >
                              <AccordionTrigger className="hover:no-underline py-3 px-4 bg-muted/30 hover:bg-muted/50 transition-colors">
                                <div className="flex items-center gap-3">
                                  <Badge className="bg-[#1f2937] hover:bg-[#1f2937] text-white font-mono rounded-md shrink-0">
                                    {String(index + 1).padStart(2, "0")}
                                  </Badge>
                                  <div className="text-left">
                                    <p className="font-bold text-sm tracking-wide text-foreground uppercase">
                                      {asset.asset_reference}
                                    </p>
                                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">
                                      {asset.asset_type?.replace(/_/g, " ") ||
                                        "General Asset"}
                                    </p>
                                  </div>
                                </div>
                              </AccordionTrigger>
                              <AccordionContent className="p-4 md:p-6 border-t">
                                <h4 className="text-sm font-bold uppercase tracking-widest text-primary mb-4">
                                  Asset Details
                                </h4>
                                <div className="flex flex-col md:flex-row gap-8">
                                  <div className="flex-1 grid grid-cols-2 gap-y-4 text-sm">
                                    <div className="space-y-1">
                                      <p className="text-muted-foreground text-xs font-medium">
                                        Asset Reference Code
                                      </p>
                                      <p className="font-bold">
                                        {asset.asset_reference}
                                      </p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-muted-foreground text-xs font-medium">
                                        Asset Type
                                      </p>
                                      <p className="font-bold capitalize">
                                        {asset.asset_type?.replace(/_/g, " ") ||
                                          "—"}
                                      </p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-muted-foreground text-xs font-medium">
                                        Floor Name
                                      </p>
                                      <p className="font-bold capitalize">
                                        {asset.floor_name || "—"}
                                      </p>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-muted-foreground text-xs font-medium">
                                        Manufacturer
                                      </p>
                                      <p className="font-bold">
                                        {asset.manufacturer || "—"}
                                      </p>
                                    </div>
                                    {asset.model && (
                                      <div className="space-y-1">
                                        <p className="text-muted-foreground text-xs font-medium">
                                          Model
                                        </p>
                                        <p className="font-bold">
                                          {asset.model}
                                        </p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Asset Image or Icon Placeholder */}
                                  <div className="shrink-0">
                                    {asset.image_url || asset.image_file ? (
                                      <div className="h-32 w-48 border border-border rounded-md overflow-hidden bg-muted/10 shadow-sm">
                                        <img
                                          src={
                                            asset.image_url || asset.image_file
                                          }
                                          alt={asset.asset_reference}
                                          className="h-full w-full object-cover"
                                        />
                                      </div>
                                    ) : (
                                      <div className="h-32 w-48 border border-dashed border-border rounded-md bg-muted/10 flex flex-col items-center justify-center text-muted-foreground">
                                        <div className="h-14 w-14 rounded-full bg-blue-600 flex items-center justify-center text-white mb-2">
                                          {(() => {
                                            const AssetIcon = getAssetIcon(
                                              asset.asset_type,
                                            );
                                            return (
                                              <AssetIcon className="h-6 w-6" />
                                            );
                                          })()}
                                        </div>
                                        <span className="text-xs font-medium opacity-60">
                                          Asset
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                        </Accordion>
                      </AccordionContent>
                    </AccordionItem>
                  );
                },
              )}
            </Accordion>
          </div>
        )}
      </div>
    </div>
  );
};
