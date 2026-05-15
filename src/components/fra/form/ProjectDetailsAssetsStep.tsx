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
import { Package, Settings2, MapPin, Hash, User, ClipboardList, Loader2, Upload, X, FileIcon } from "lucide-react";
import { AssetDrawer } from "./FRAScopeStep";
import { uploadFRADocument } from "@/services/fra";
import { useToast } from "@/hooks/use-toast";

export const ProjectDetailsAssetsStep = ({
    form,
    onAutoSave,
}: {
    form: UseFormReturn<any>;
    onAutoSave?: (data: any) => Promise<void>;
}) => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [uploading, setUploading] = useState(false);
    const { toast } = useToast();

    const documents = form?.watch("documents") || [];

    const selectedBuilding = form?.watch("building");
    const selectedFloors = form?.watch("floors") || [];
    const assetsScope = form?.watch("assets_scope") || [];
    const fraType = form?.watch("fra_type");

    // NEW ADDITION: Force clear the default value ONLY on the "New" project route
    useEffect(() => {
        if (typeof window !== "undefined" && window.location.pathname.includes("/new")) {
            // If the field hasn't been manually touched by the user yet, clear it
            if (!form?.formState.dirtyFields.fra_type) {
                // Setting it to an empty string triggers the "Select Type" placeholder
                form?.setValue("fra_type", "");
            }
        }
    }, [form]);

    const selectedAssetIds = useMemo(
        () => new Set<string>(assetsScope.map((a: any) => a.asset)),
        [assetsScope]
    );

    const { data: buildings } = useQuery({
        queryKey: ["buildings", "fra-project-details-assets-step"],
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

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setUploading(true);
        try {
            const newDocuments = [...documents];
            for (const file of Array.from(files)) {
                const result = await uploadFRADocument(file);
                newDocuments.push(result);
            }
            form?.setValue("documents", newDocuments, { shouldDirty: true });
            toast({ title: "Success", description: "Files uploaded successfully." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to upload files.", variant: "destructive" });
        } finally {
            setUploading(false);
        }
    };

    const removeDocument = (index: number) => {
        const newDocuments = [...documents];
        newDocuments.splice(index, 1);
        form?.setValue("documents", newDocuments, { shouldDirty: true });
    };

    const handleSaveSelection = async (ids: Set<string>) => {
        const dueDate = form?.getValues("due_date") || new Date().toISOString().split("T")[0];
        const newScope = Array.from(ids).map((assetId) => ({
            asset: assetId,
            status: "draft",
            due_date: dueDate,
        }));

        form?.setValue("assets_scope", newScope, { shouldValidate: true });

        if (onAutoSave) {
            await onAutoSave(form?.getValues());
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
                                <p className="font-semibold text-foreground">{form?.watch("job_number") || "—"}</p>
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
                            control={form?.control}
                            name="fra_type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Project Type <span className="text-destructive">*</span></FormLabel>
                                    <Select value={field.value} onValueChange={(value) => {
                                        field?.onChange(value);
                                        form?.clearErrors("fra_type");
                                    }}>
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
                            control={form?.control}
                            name="due_date"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Due Date <span className="text-destructive">*</span></FormLabel>
                                    <FormControl>
                                        <Input type="date" className="shadow-sm" {...field} onChange={(e) => {
                                            field?.onChange(e);
                                            form?.clearErrors("due_date");
                                        }}
                                            min={new Date().toISOString().split("T")[0]} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form?.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Description <span className="text-destructive">*</span></FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Brief project description..." className="min-h-[100px] resize-none shadow-sm" {...field} onChange={(e) => {
                                        field?.onChange(e);
                                        form?.clearErrors("description");
                                    }} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form?.control}
                        name="action_required"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Action Required <span className="text-destructive">*</span></FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Actions required..." className="min-h-[100px] resize-none shadow-sm" {...field} onChange={(e) => {
                                        field?.onChange(e);
                                        form?.clearErrors("action_required");
                                    }} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Documents Uploader - Styled as per requirement */}
                    <div className="space-y-3 pt-2">
                        <FormLabel className="text-foreground font-medium">Documents</FormLabel>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center border rounded-md overflow-hidden shadow-sm bg-background focus-within:ring-1 focus-within:ring-ring focus-within:border-primary transition-all">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={uploading}
                                    className="rounded-none border-r h-10 px-4 bg-muted/20 hover:bg-muted/30 text-muted-foreground font-medium transition-colors"
                                    onClick={() => document.getElementById("file-upload")?.click()}
                                >
                                    {uploading ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <Upload className="h-4 w-4" />
                                            <span>Choose files</span>
                                        </div>
                                    )}
                                </Button>
                                <div className="flex-1 px-4 text-sm text-muted-foreground truncate">
                                    {documents.length === 0 ? "No file chosen" : `${documents.length} file(s) selected`}
                                </div>
                                <input
                                    id="file-upload"
                                    type="file"
                                    multiple
                                    className="hidden"
                                    onChange={handleFileUpload}
                                />
                            </div>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 px-0.5">
                                <span className="font-semibold uppercase text-[9px] px-1 py-0.5 bg-muted rounded leading-none">Note:</span>
                                Supported file extensions: png, jpg, jpeg, txt, pdf, doc, docx, csv, xls, xlsx, zip
                            </p>
                        </div>

                        {/* Uploaded Documents List */}
                        {documents.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3 p-3 rounded-lg border border-dashed border-border/60 bg-muted/5">
                                {documents.map((doc: any, index: number) => (
                                    <Badge
                                        key={index}
                                        variant="secondary"
                                        className="flex items-center gap-2 py-1.5 px-3 text-xs bg-card hover:bg-muted/30 border border-border shadow-sm transition-all"
                                    >
                                        <FileIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                        <span className="max-w-[200px] truncate font-medium">{doc.filename}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeDocument(index)}
                                            className="ml-1 rounded-full p-0.5 hover:bg-destructive/10 hover:text-destructive transition-colors"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>

                </CardContent>
            </Card>

            {/* 3. PREMIUM ASSET SCOPE CARD */}
            <Card className="shadow-sm border-border bg-card overflow-hidden">
                <CardHeader className="border-b border-border bg-muted/10 pb-4">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
                            <div className="flex items-center gap-2">
                                <Package className="h-5 w-5 text-foreground" />
                                <CardTitle className="text-lg">Building details</CardTitle>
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
