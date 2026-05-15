import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { FRA_TYPE_CHOICES } from "@/lib/fraConstants";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import { listUsers } from "@/services/users";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, MapPin, Building2, CheckCircle2, User, FileText, ChevronDown, Save, UserPlus, Shield } from "lucide-react";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

export const ProjectReviewStep = ({ form, onSubmit, onAssign }: {
    form: UseFormReturn<any>,
    onSubmit: () => void,
    onAssign: () => void
}) => {
    const formValues = form.getValues();
    const selectedCustomerId = formValues.customer;
    const selectedBuildingId = formValues.building;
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
    const customerName = selectedCustomer?.name || "—";
    const customerLogo = selectedCustomer?.company_logo;
    const buildingName = buildings?.find((b) => b.id === selectedBuildingId)?.name || "—";
    const buildingAddress = buildings?.find((b) => b.id === selectedBuildingId)?.address || "—";
    const surveyorName = users?.find((u: any) => u.id === formValues.surveyor)?.full_name || "Not assigned";

    const selectedAssets = allAssets?.filter((a: any) => selectedAssetIds.has(a.id)) || [];

    // Group assets by floor
    const groupedAssets = selectedAssets.reduce((acc: any, asset: any) => {
        const floorName = asset.floor_name || "Unassigned Floor";
        if (!acc[floorName]) acc[floorName] = [];
        acc[floorName].push(asset);
        return acc;
    }, {});

    return (
        <div className="space-y-8 bg-white p-2 md:p-10 rounded-lg shadow-sm border border-border/50 w-full">
            {/* Professional Report Header */}
            <div className="flex flex-col md:flex-row justify-between items-start border-b-2 border-primary pb-8 mb-8 gap-6">
                <div className="flex items-center gap-6">
                    <div className="h-20 w-20 bg-muted/20 flex items-center justify-center rounded-lg shadow-inner border border-border overflow-hidden">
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
                <div className="text-right">
                    <h2 className="text-xl font-bold text-foreground">PROJECT SUMMARY REPORT</h2>
                    <p className="text-sm text-muted-foreground font-medium">Ref: {formValues.job_number || "Draft"}</p>
                    <p className="text-xs text-muted-foreground">Generated: {new Date().toLocaleDateString()}</p>
                    <Badge variant="outline" className="mt-2 border-primary/30 text-primary uppercase text-[10px] tracking-wider">Report Phase: Final Review</Badge>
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
                            <span className="font-bold">{formValues.due_date || "Not set"}</span>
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
                        No assets selected in scope.
                    </p>
                ) : (
                    <Accordion type="multiple" defaultValue={Object.keys(groupedAssets)} className="w-full space-y-4">
                        {Object.entries(groupedAssets).map(([floorName, floorAssets]: [string, any]) => (
                            <AccordionItem key={floorName} value={floorName} className="border border-border rounded-lg px-4 bg-muted/5 shadow-sm">
                                <AccordionTrigger className="hover:no-underline py-4">
                                    <div className="flex items-center gap-3 text-left">
                                        <div className="h-8 w-8 bg-primary/10 rounded flex items-center justify-center font-bold text-primary text-xs">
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
                                                    <div className="h-10 w-10 bg-muted/50 rounded flex items-center justify-center">
                                                        <FileText className="h-5 w-5 text-muted-foreground" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold">{asset.asset_reference}</p>
                                                        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">
                                                            Type: {asset.asset_type?.replace(/_/g, ' ') || 'General Asset'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-8 text-right">
                                                    <div className="hidden md:block">
                                                        <p className="text-[9px] uppercase font-bold text-muted-foreground tracking-widest leading-tight">Verification Status</p>
                                                        <Badge variant="outline" className="h-5 text-[9px] font-bold border-primary/20 text-primary mt-1">Pending Assessment</Badge>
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

            {/* Verification Footer Text */}
            <div className="p-8 bg-muted/30 rounded-xl border-2 border-dashed border-muted flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-1">
                    <h4 className="font-black text-foreground uppercase tracking-widest">Acknowledgment & Submission</h4>
                    <p className="text-xs text-muted-foreground italic">By proceeding, you acknowledge that the assessment scope and details above are accurate based on current requirements.</p>
                </div>
                <div className="flex gap-4 w-full md:w-auto">
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1 md:flex-none h-12 px-6 font-bold uppercase tracking-widest text-xs border-primary text-primary hover:bg-primary/5"
                        onClick={onSubmit}
                    >
                        <Save className="mr-2 h-4 w-4" />
                        Submit & Save
                    </Button>
                    <Button
                        type="button"
                        className="flex-1 md:flex-none h-12 px-6 font-bold uppercase tracking-widest text-xs shadow-lg"
                        onClick={onAssign}
                    >
                        <UserPlus className="mr-2 h-4 w-4" />
                        Submit & Assign
                    </Button>
                </div>
            </div>
        </div>
    );
};

