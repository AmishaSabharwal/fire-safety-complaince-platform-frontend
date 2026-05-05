import { useState, useMemo, useEffect } from "react";
import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { FRA_TYPE_CHOICES } from "@/lib/fraConstants";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Package, Settings2, MapPin, Hash, User, ClipboardList } from "lucide-react";
import { AssetDrawer } from "./FRAScopeStep";

export const ProjectDetailsAssetsStep = ({
    form,
    onAutoSave,
}: {
    form: UseFormReturn<any>;
    onAutoSave?: (data: any) => Promise<void>;
}) => {
    const [drawerOpen, setDrawerOpen] = useState(false);

    const selectedBuilding = form.watch("building");
    const selectedFloors = form.watch("floors") || [];
    const assetsScope = form.watch("assets_scope") || [];
    const fraType = form.watch("fra_type");

    // NEW ADDITION: Force clear the default value ONLY on the "New" project route
    useEffect(() => {
        if (typeof window !== "undefined" && window.location.pathname.includes("/new")) {
            // If the field hasn't been manually touched by the user yet, clear it
            if (!form.formState.dirtyFields.fra_type) {
                // Setting it to an empty string triggers the "Select Type" placeholder
                form.setValue("fra_type", ""); 
            }
        }
    }, [form]);

    const selectedAssetIds = useMemo(
        () => new Set<string>(assetsScope.map((a: any) => a.asset)),
        [assetsScope]
    );

    const { data: buildings } = useQuery({
        queryKey: ["buildings"],
        queryFn: () => listBuildings(),
        enabled: !!selectedBuilding,
    });

    const { data: floors = [] } = useQuery({
        queryKey: ["floors", selectedBuilding],
        queryFn: () => listFloors({ building: selectedBuilding }),
        enabled: !!selectedBuilding,
    });

    const { data: assets = [], isLoading: assetsLoading } = useQuery({
        queryKey: ["assets", selectedBuilding, selectedFloors, fraType],
        queryFn: () => listAssets({
            building: selectedBuilding,
            ...(selectedFloors.length > 0 ? { floor__in: selectedFloors.join(',') } : {}),
            ...(fraType ? { project_type: fraType } : {})
        }),
        enabled: !!selectedBuilding,
    });

    const selectedBuildingObj = buildings?.find((b: any) => b.id === selectedBuilding);

    const handleSaveSelection = async (ids: Set<string>) => {
        const dueDate = form.getValues("due_date") || new Date().toISOString().split("T")[0];
        const newScope = Array.from(ids).map((assetId) => ({
            asset: assetId,
            status: "draft",
            due_date: dueDate,
        }));

        form.setValue("assets_scope", newScope, { shouldValidate: true });

        if (onAutoSave) {
            await onAutoSave(form.getValues());
        }
    };

    return (
        <div className="space-y-6 w-full">

            {/* 1. PREMIUM READ-ONLY CONTEXT CARD */}
            <Card className="shadow-sm border-border bg-card">
                <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-border">
                        <div className="flex items-start gap-3 md:pr-6">
                            <div className="p-2 bg-muted/50 rounded-md border border-border/50">
                                <Hash className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Job Number</p>
                                <p className="font-semibold text-foreground">{form.watch("job_number") || "—"}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 pt-4 md:pt-0 md:px-6">
                            <div className="p-2 bg-muted/50 rounded-md border border-border/50">
                                <User className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Customer</p>
                                <p className="font-semibold text-foreground">{selectedBuildingObj?.customer_name || "—"}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 pt-4 md:pt-0 md:pl-6 overflow-hidden">
                            <div className="p-2 bg-muted/50 rounded-md border border-border/50 shrink-0">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Building Address</p>
                                <p className="font-semibold text-foreground truncate" title={selectedBuildingObj?.address || ""}>
                                    {selectedBuildingObj?.address || "—"}
                                </p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* 2. PREMIUM FORM CARD */}
            <Card className="shadow-sm border-border bg-card">
                <CardHeader className="border-b border-border pb-4 bg-muted/10">
                    <div className="flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-foreground" />
                        <CardTitle className="text-lg">Assessment Details</CardTitle>
                    </div>
                    <CardDescription>Configure the scope and actions required for this project.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                            control={form.control}
                            name="fra_type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Project Type <span className="text-destructive">*</span></FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="shadow-sm">
                                                <SelectValue placeholder="Select Type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {FRA_TYPE_CHOICES.map((choice) => (
                                                <SelectItem key={choice.value} value={choice.value}>
                                                    {choice.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="due_date"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Due Date <span className="text-destructive">*</span></FormLabel>
                                    <FormControl>
                                        <Input type="date" className="shadow-sm" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Description <span className="text-destructive">*</span></FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Brief project description..." className="min-h-[100px] resize-none shadow-sm" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="action_required"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Action Required <span className="text-destructive">*</span></FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Actions required..." className="min-h-[100px] resize-none shadow-sm" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </CardContent>
            </Card>

            {/* 3. PREMIUM ASSET SCOPE CARD */}
            <Card className="shadow-sm border-border bg-card overflow-hidden">
                <CardHeader className="border-b border-border bg-muted/10 pb-4">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
                            <div className="flex items-center gap-2">
                                <Package className="h-5 w-5 text-foreground" />
                                <CardTitle className="text-lg">Asset Scope</CardTitle>
                            </div>
                            
                            <CardDescription className="md:ml-2">
                                {selectedAssetIds.size === 0 ? (
                                    "No assets selected yet."
                                ) : (
                                    `${selectedAssetIds.size} assets included in this assessment.`
                                )}
                            </CardDescription>
                        </div>

                        <Button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            className="shrink-0 gap-2 shadow-sm"
                            variant={selectedAssetIds.size === 0 && fraType ? "default" : "outline"}
                            disabled={!fraType} // Still securely disabled if no fraType
                        >
                            <Settings2 className="h-4 w-4" />
                            Manage Assets
                        </Button>
                    </div>
                </CardHeader>
                
                {selectedAssetIds.size > 0 && (
                    <CardContent className="pt-6">
                        <div className="flex flex-wrap gap-2">
                            {assets
                                .filter((a) => selectedAssetIds.has(a.id))
                                .slice(0, 15)
                                .map((a) => (
                                    <Badge key={a.id} variant="secondary" className="px-3 py-1 text-xs font-mono border shadow-sm">
                                        {a.asset_reference}
                                    </Badge>
                                ))}
                            {selectedAssetIds.size > 15 && (
                                <Badge variant="outline" className="px-3 py-1 text-xs bg-transparent border-dashed">
                                    +{selectedAssetIds.size - 15} more
                                </Badge>
                            )}
                        </div>
                    </CardContent>
                )}
            </Card>
            <AssetDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                buildingName={selectedBuildingObj?.name || "Selected Building"}
                assets={assets}
                floors={floors}
                assetsLoading={assetsLoading}
                selectedIds={selectedAssetIds}
                onSave={handleSaveSelection}
                selectedFloors={selectedFloors}
            />
        </div>
    );
};