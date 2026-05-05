import { useState, useMemo } from "react";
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
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, Settings2 } from "lucide-react";

// Using the exported AssetDrawer from the scope step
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
        queryKey: ["assets", selectedBuilding],
        queryFn: () => listAssets({ building: selectedBuilding }),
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
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="fra_type"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Project Type *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger>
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
                            <FormLabel>Due Date *</FormLabel>
                            <FormControl>
                                <Input type="date" {...field} />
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
                        <FormLabel>Description *</FormLabel>
                        <FormControl>
                            <Textarea placeholder="Brief project description..." className="min-h-[80px] resize-none" {...field} />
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
                        <FormLabel>Action *</FormLabel>
                        <FormControl>
                            <Textarea placeholder="Actions required..." className="min-h-[80px] resize-none" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            {/* Asset Selection trigger */}
            <div className="pt-4 border-t">
                <h3 className="text-lg font-semibold mb-4">Select Assets</h3>
                <Card className="border border-border bg-muted/5">
                    <CardContent className="p-5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="bg-primary/10 rounded-full p-3 shrink-0">
                                <Package className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                                <p className="font-medium text-foreground">Asset Scope</p>
                                {selectedAssetIds.size === 0 ? (
                                    <p className="text-sm text-muted-foreground mt-1">
                                        No assets selected yet.
                                    </p>
                                ) : (
                                    <p className="text-sm text-muted-foreground mt-1">
                                        <span className="font-bold text-foreground">{selectedAssetIds.size}</span> assets selected
                                    </p>
                                )}
                            </div>
                        </div>
                        <Button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            className="shrink-0 gap-2"
                            variant={selectedAssetIds.size === 0 ? "default" : "outline"}
                        >
                            <Settings2 className="h-4 w-4" />
                            Manage Assets
                        </Button>
                    </CardContent>
                </Card>

                {selectedAssetIds.size > 0 && (
                    <div className="mt-4">
                        <div className="flex flex-wrap gap-1.5">
                            {assets
                                .filter((a) => selectedAssetIds.has(a.id))
                                .slice(0, 10)
                                .map((a) => (
                                    <Badge key={a.id} variant="secondary" className="text-xs font-mono">
                                        {a.asset_reference}
                                    </Badge>
                                ))}
                            {selectedAssetIds.size > 10 && (
                                <Badge variant="outline" className="text-xs">
                                    +{selectedAssetIds.size - 10} more
                                </Badge>
                            )}
                        </div>
                    </div>
                )}
            </div>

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
