import { useQuery } from "@tanstack/react-query";
import { FRA_TYPE_CHOICES } from "@/lib/fraConstants";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listAssets } from "@/services/assets";
import { listUsers } from "@/services/users";
import { Badge } from "@/components/ui/badge";
import { Package, MapPin, Building2, FileText } from "lucide-react";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger
} from "@/components/ui/accordion";
import { FRA } from "@/services/fra";

export const ProjectSummaryReport = ({ fra }: { fra: FRA }) => {
    const selectedCustomerId = fra.customer;
    const selectedBuildingId = fra.building;
    const assetsScope = fra.assets_scope || [];
    const selectedAssetIds = new Set(assetsScope.map((a: any) => a.asset));
    
    // Fallback to fra.fra_type mapping if fra type label is needed
    const projType = FRA_TYPE_CHOICES.find((c) => c.value === fra.fra_type)?.label || fra.fra_type;

    const { data: customers } = useQuery({
        queryKey: ["customers"],
        queryFn: () => listCustomers({ ordering: "name" }),
    });

    const { data: buildings } = useQuery({
        queryKey: ["buildings", selectedCustomerId],
        queryFn: () => listBuildings({ customer: selectedCustomerId }),
        enabled: !!selectedCustomerId,
    });

    const { data: allAssets } = useQuery({
        queryKey: ["assets", selectedBuildingId],
        queryFn: () => listAssets({ building: selectedBuildingId }),
        enabled: !!selectedBuildingId,
    });

    const { data: users } = useQuery({
        queryKey: ["users"],
        queryFn: () => listUsers(),
    });

    const selectedCustomer = customers?.find((c) => c.id === selectedCustomerId);
    const customerName = fra.customer_name || selectedCustomer?.name || "—";
    const customerLogo = selectedCustomer?.company_logo;
    const buildingName = fra.building_name || buildings?.find((b) => b.id === selectedBuildingId)?.name || "—";
    const buildingAddress = fra.site_address || buildings?.find((b) => b.id === selectedBuildingId)?.address || "—";
    const surveyorName = users?.find((u: any) => u.id === fra.surveyor)?.full_name || "Not assigned";

    const selectedAssets = allAssets?.filter((a: any) => selectedAssetIds.has(a.id)) || [];

    // Group assets by floor
    const groupedAssets = selectedAssets.reduce((acc: any, asset: any) => {
        const floorName = asset.floor_name || "Unassigned Floor";
        if (!acc[floorName]) acc[floorName] = [];
        acc[floorName].push(asset);
        return acc;
    }, {});

    return (
        <div className="space-y-8 bg-white p-6 md:p-12 rounded-lg shadow-sm border border-border w-full">
            {/* Professional Report Header */}
            <div className="flex flex-col md:flex-row justify-between items-start border-b-2 border-primary pb-8 mb-8 gap-6">
                <div className="flex items-center gap-6">
                    <div className="h-20 w-20 bg-muted/20 flex items-center justify-center rounded-lg shadow-inner border border-border overflow-hidden shrink-0">
                        {customerLogo ? (
                            <img src={customerLogo} alt={customerName} className="h-full w-full object-contain p-2" />
                        ) : (
                            <Building2 className="h-10 w-10 text-muted-foreground/40" />
                        )}
                    </div>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight text-primary uppercase">{customerName}</h1>
                        <p className="text-xs font-bold text-muted-foreground tracking-widest uppercase">Client Project Assessment</p>
                    </div>
                </div>
                <div className="text-left md:text-right">
                    <h2 className="text-xl font-bold text-foreground">PROJECT SUMMARY REPORT</h2>
                    <p className="text-sm text-muted-foreground font-medium">Ref: {fra.job_number || "Draft"}</p>
                    <p className="text-xs text-muted-foreground">Generated: {new Date(fra.created_at).toLocaleDateString()}</p>
                    <Badge variant="outline" className="mt-2 border-primary/30 text-primary uppercase text-[10px] tracking-wider">
                        Report Phase: {fra.status.replace('_', ' ')}
                    </Badge>
                </div>
            </div>

            {/* Overview Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <h3 className="text-sm font-black text-primary uppercase tracking-widest border-l-4 border-primary pl-3">Project Details</h3>
                    <div className="space-y-3 pl-4">
                        <div className="flex justify-between items-center text-sm border-b border-muted py-1">
                            <span className="text-muted-foreground font-medium">Customer</span>
                            <span className="font-bold">{customerName}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm border-b border-muted py-1">
                            <span className="text-muted-foreground font-medium">Assessment Type</span>
                            <span className="font-bold">{projType}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm border-b border-muted py-1">
                            <span className="text-muted-foreground font-medium">Project Due Date</span>
                            <span className="font-bold">{fra.due_date ? new Date(fra.due_date).toLocaleDateString() : "Not set"}</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-sm font-black text-primary uppercase tracking-widest border-l-4 border-primary pl-3">Location & Execution</h3>
                    <div className="space-y-3 pl-4">
                        <div className="flex items-start gap-2 text-sm border-b border-muted py-1">
                            <Building2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                            <span className="font-bold">{buildingName}</span>
                        </div>
                        <div className="flex items-start gap-2 text-sm border-b border-muted py-1">
                            <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                            <span className="text-muted-foreground">{buildingAddress}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm border-b border-muted py-1 mt-1">
                            <span className="text-muted-foreground font-medium">Assigned Surveyor</span>
                            <span className="font-bold text-primary">{surveyorName}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Asset Report Style Section with Accordion */}
            <div className="space-y-6 pt-6">
                <div className="flex items-center gap-3 border-b-2 border-muted pb-3">
                    <Package className="h-6 w-6 text-primary" />
                    <h3 className="text-xl font-black uppercase tracking-tight">Attached Assets Scope</h3>
                    <Badge className="ml-auto bg-primary text-primary-foreground hover:bg-primary/90">
                        {selectedAssets.length} Units Total
                    </Badge>
                </div>

                {Object.keys(groupedAssets).length === 0 ? (
                    <p className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border-dashed border-2">
                        No assets in scope.
                    </p>
                ) : (
                    <Accordion type="multiple" defaultValue={Object.keys(groupedAssets)} className="w-full space-y-4">
                        {Object.entries(groupedAssets).map(([floorName, floorAssets]: [string, any]) => (
                            <AccordionItem key={floorName} value={floorName} className="border border-border rounded-lg px-4 bg-muted/5 shadow-sm">
                                <AccordionTrigger className="hover:no-underline py-4">
                                    <div className="flex items-center gap-3 text-left">
                                        <div className="h-8 w-8 bg-primary/10 rounded flex items-center justify-center font-bold text-primary text-xs shrink-0">
                                            {floorName.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-bold text-foreground inline-block">{floorName}</p>
                                            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">{floorAssets.length} Assets Attached</p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-2 pb-6">
                                    <div className="grid grid-cols-1 gap-3 pl-2">
                                        {floorAssets.map((asset: any) => (
                                            <div key={asset.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-white border border-border rounded-md shadow-sm gap-4 transition-all hover:border-primary/30">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 bg-muted/50 rounded flex items-center justify-center shrink-0">
                                                        <FileText className="h-5 w-5 text-muted-foreground" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold">{asset.asset_reference}</p>
                                                        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">
                                                            Type: {asset.asset_type?.replace(/_/g, ' ') || 'General Asset'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                )}
            </div>
            
            <div className="mt-12 text-center text-xs text-muted-foreground border-t pt-8">
               <p>This is a system generated report. No signature required.</p>
               <p>Fire Safety Operations Platform</p>
            </div>
        </div>
    );
};
