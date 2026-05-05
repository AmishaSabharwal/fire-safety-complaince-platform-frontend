import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { FRA_TYPE_CHOICES } from "@/lib/fraConstants";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, MapPin, Building2, CheckCircle2 } from "lucide-react";

export const ProjectReviewStep = ({ form }: { form: UseFormReturn<any> }) => {
    const formValues = form.getValues();
    const selectedCustomerId = formValues.customer;
    const selectedBuildingId = formValues.building;
    const selectedFloorIds = formValues.floors || [];
    const assetsScope = formValues.assets_scope || [];
    const selectedAssetIds = new Set(assetsScope.map((a: any) => a.asset));
    const projType = FRA_TYPE_CHOICES.find((c) => c.value === formValues.fra_type)?.label || formValues.fra_type;

    const { data: customers } = useQuery({
        queryKey: ["customers"],
        queryFn: () => listCustomers({ ordering: "name" }),
    });

    const { data: buildings } = useQuery({
        queryKey: ["buildings", selectedCustomerId],
        queryFn: () => listBuildings({ customer: selectedCustomerId }),
        enabled: !!selectedCustomerId,
    });

    const { data: floors } = useQuery({
        queryKey: ["floors", selectedBuildingId],
        queryFn: () => listFloors({ building: selectedBuildingId }),
        enabled: !!selectedBuildingId,
    });

    const { data: allAssets } = useQuery({
        queryKey: ["assets", selectedBuildingId],
        queryFn: () => listAssets({ building: selectedBuildingId }),
        enabled: !!selectedBuildingId,
    });

    const customerName = customers?.find((c) => c.id === selectedCustomerId)?.name || "—";
    const buildingName = buildings?.find((b) => b.id === selectedBuildingId)?.name || "—";
    const buildingAddress = buildings?.find((b) => b.id === selectedBuildingId)?.address || "—";

    const selectedAssets = allAssets?.filter((a: any) => selectedAssetIds.has(a.id)) || [];

    // Group assets by floor
    const groupedAssets = selectedAssets.reduce((acc: any, asset: any) => {
        const floorName = asset.floor_name || "Unassigned Floor";
        if (!acc[floorName]) acc[floorName] = [];
        acc[floorName].push(asset);
        return acc;
    }, {});

    return (
        <div className="space-y-8">
            {/* Overview Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Project Info</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Customer</span>
                            <span className="font-semibold">{customerName}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Type</span>
                            <span className="font-semibold">{projType}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Due Date</span>
                            <span className="font-semibold">{formValues.due_date || "Not set"}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Location</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex items-start gap-2 text-sm">
                            <Building2 className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <span className="font-semibold">{buildingName}</span>
                        </div>
                        <div className="flex items-start gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <span className="text-muted-foreground">{buildingAddress}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Asset Report Style Section */}
            <div className="space-y-6">
                <div className="flex items-center gap-2 border-b pb-2">
                    <Package className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-bold">Asset Scope Summary</h3>
                    <Badge variant="secondary" className="ml-auto">
                        {selectedAssets.length} Assets Selected
                    </Badge>
                </div>

                {Object.keys(groupedAssets).length === 0 ? (
                    <p className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border-dashed border-2">
                        No assets selected in scope.
                    </p>
                ) : (
                    Object.entries(groupedAssets).map(([floorName, floorAssets]: [string, any]) => (
                        <div key={floorName} className="space-y-4">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-muted-foreground">{floorName}</span>
                                <span className="text-xs text-muted-foreground">({floorAssets.length} assets)</span>
                                <div className="flex-1 border-b" />
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                {floorAssets.map((asset: any) => (
                                    <Card key={asset.id} className="overflow-hidden border-l-4 border-l-primary/30">
                                        <CardContent className="p-0">
                                            {/* Asset Header */}
                                            <div className="p-4 bg-muted/10 flex items-center justify-between border-b">
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-primary/10 p-2 rounded">
                                                        <Package className="h-4 w-4 text-primary" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold">{asset.asset_reference}</p>
                                                        <p className="text-xs text-muted-foreground capitalize">{asset.asset_type?.replace(/_/g, ' ') || 'General Asset'}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Asset Details Grid */}
                                            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6">
                                                <div className="space-y-1">
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Asset Reference Code</p>
                                                    <p className="text-sm">{asset.asset_reference}</p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Asset Type</p>
                                                    <p className="text-sm capitalize">{asset.asset_type?.replace(/_/g, ' ')}</p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Floor Name</p>
                                                    <p className="text-sm">{floorName}</p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="p-6 bg-primary/5 rounded-lg border border-primary/20 flex items-center justify-between">
                <div>
                    <h4 className="font-bold text-primary">Final Verification</h4>
                    <p className="text-sm text-muted-foreground">Please review the details above. Clicking "Review & Submit" will create this project.</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-primary/40" />
            </div>
        </div>
    );
};
