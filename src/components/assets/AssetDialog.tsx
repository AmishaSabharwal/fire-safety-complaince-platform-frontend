import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  createAsset,
  getAssetReference,
  linkPartToAsset,
  removePartFromAsset,
  updateAsset,
} from "@/services/assets";
import { uploadAndGetUrl } from "@/services/files";
import { listParts } from "@/services/parts";
import { api } from "@/lib/api";
import { getAssetQrUrl } from "@/lib/assetQr";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  Package,
  ChevronRight,
  Info,
  Layers,
  QrCode,
  Camera,
  X,
  Upload,
} from "lucide-react";

const ASSET_TYPES = [
  { value: "fire_door", label: "Fire Door" },
  { value: "fire_damper", label: "Fire Damper" },
  { value: "fire_shutter", label: "Fire Shutter" },
  { value: "aov", label: "AOV (Smoke Vent)" },
  { value: "fire_curtain", label: "Fire Curtain" },
  { value: "smoke_vent", label: "Smoke Vent" },
  { value: "dry_riser", label: "Dry Riser" },
  { value: "fire_alarm", label: "Fire Alarm" },
  { value: "fire_extinguisher", label: "Fire Extinguisher" },
  { value: "smoke_detector", label: "Smoke Detector" },
  { value: "sprinkler", label: "Sprinkler" },
  { value: "other", label: "Other" },
];

const DOOR_CATEGORIES = [
  { value: "communal", label: "Communal" },
  { value: "flat_entrance", label: "Flat Entrance" },
  { value: "riser", label: "Riser" },
  { value: "other", label: "Other" },
];

const DAMPER_CATEGORIES = [
  { value: "duct", label: "Duct" },
  { value: "ceiling", label: "Ceiling" },
  { value: "wall", label: "Wall" },
];

const getRelevantPartCategories = (assetType: string): string[] => {
  const mapping: Record<string, string[]> = {
    fire_door: [
      "door_closer",
      "hinge",
      "seal",
      "glass_panel",
      "frame",
      "ironmongery",
    ],
    fire_damper: ["other"],
    fire_shutter: ["other"],
    aov: ["other"],
    fire_curtain: ["other"],
    smoke_vent: ["other"],
    dry_riser: ["other"],
    emergency_lighting: ["other"],
  };
  return mapping[assetType] || ["other"];
};

const assetSchema = z.object({
  asset_reference: z.string().min(1, "Asset reference is required"),
  asset_type: z.string().optional(),
  asset_category: z.string().optional(),
  fire_rating: z.string().optional(),
  origin: z.enum(["existing", "new_installation"]),
  compliance_status: z.enum([
    "compliant",
    "non_compliant",
    "requires_inspection",
    "not_inspected",
    "work_in_progress",
  ]),
  manufacturer: z.string().optional(),
  model: z.string().optional(),
  installation_date: z.string().optional(),
  certification_number: z.string().optional(),
  warranty_expiry: z.string().optional(),
  last_service_date: z.string().optional(),
  service_interval_months: z.string().optional(),
  notes: z.string().optional(),
});

type AssetFormValues = z.infer<typeof assetSchema>;

interface AssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  floorId: string;
  asset?: any;
  initialPosition?: { x: number; y: number } | null;
  startWithScanner?: boolean;
}

export const AssetDialog = ({
  open,
  onOpenChange,
  onSuccess,
  floorId,
  asset,
  initialPosition,
  startWithScanner = false,
}: AssetDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>([]);
  const [manualOpen, setManualOpen] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>(
    asset?.model_id || "",
  );
  const [scanning, setScanning] = useState(false);
  const [assetImageFile, setAssetImageFile] = useState<File | null>(null);
  const [assetImagePreviewUrl, setAssetImagePreviewUrl] = useState<
    string | null
  >(null);
  const [uploadedAssetImage, setUploadedAssetImage] = useState<{
    id: string;
    file_url: string;
  } | null>(null);
  const scannerRef = useRef<any>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const isEditing = !!asset;

  const form = useForm<AssetFormValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      asset_reference: asset?.asset_reference || "",
      asset_type: asset?.asset_type || "fire_door",
      asset_category: asset?.asset_category || "",
      fire_rating: asset?.fire_rating || "",
      origin: asset?.origin || "new_installation",
      compliance_status: asset?.compliance_status || "not_inspected",
      manufacturer: asset?.manufacturer || "",
      model: asset?.model || "",
      installation_date: asset?.installation_date || "",
      certification_number: asset?.certification_number || "",
      warranty_expiry: asset?.warranty_expiry || "",
      last_service_date: asset?.last_service_date || "",
      service_interval_months: asset?.service_interval_months?.toString() || "",
      notes: asset?.notes || "",
    },
  });

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {}
      scannerRef.current = null;
    }
    setScanning(false);
  }, []);

  const startScanner = useCallback(async () => {
    if (scanning) return;
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("asset-qr-reader");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          const match = decodedText.match(
            /\/(?:asset-qr|assets)\/([a-f0-9-]+)(?:\/detail)?/i,
          );
          if (match) {
            stopScanner();
            onOpenChange(false);
            navigate(`/asset-qr/${match[1]}`);
          } else {
            // Use scanned text as asset reference
            form?.setValue("asset_reference", decodedText);
            stopScanner();
            toast({
              title: "QR scanned",
              description: "Reference populated from QR code",
            });
          }
        },
        () => {},
      );
      setScanning(true);
    } catch (err: any) {
      toast({
        title: "Camera error",
        description: err.message || "Could not access camera",
        variant: "destructive",
      });
    }
  }, [form, scanning, stopScanner, navigate, onOpenChange, toast]);

  // Auto-start scanner if requested
  useEffect(() => {
    if (open && startWithScanner && !scanning && !isEditing) {
      const timer = setTimeout(() => startScanner(), 300);
      return () => clearTimeout(timer);
    }
  }, [open, startWithScanner, scanning, isEditing, startScanner]);

  // Cleanup scanner on close
  useEffect(() => {
    if (!open) {
      stopScanner();
    }
  }, [open, stopScanner]);

  // Fetch assemblies from parts_library
  const { data: assetModels } = useQuery({
    queryKey: ["assemblies-for-dialog"],
    queryFn: () => listParts({ is_assembly: true, status: "active" }),
    enabled: open,
  });

  // Fetch assembly → child parts mapping
  const { data: modelPartsMap } = useQuery({
    queryKey: ["part-components-map"],
    queryFn: async () => {
      const res = await api.get<{ data: any[] }>("/api/parts/components/");
      const items = res?.data || (res as any);
      const map: Record<string, string[]> = {};
      (Array.isArray(items) ? items : []).forEach((r: any) => {
        const parentId = r?.parent_part_id || r?.parent_part;
        const childId = r?.child_part_id || r?.child_part;
        if (!map[parentId]) map[parentId] = [];
        map[parentId].push(childId);
      });
      return map;
    },
    enabled: open,
  });

  // When an assembly is selected, auto-populate fields and parts
  const handleModelSelect = (modelId: string) => {
    setSelectedModelId(modelId);
    if (modelId === "none") {
      return;
    }
    const model = assetModels?.find((m: any) => m?.id === modelId);
    if (model) {
      if (model?.asset_type) form?.setValue("asset_type", model?.asset_type);
      if (model?.fire_rating) form?.setValue("fire_rating", model?.fire_rating);
      if (model?.manufacturer)
        form?.setValue("manufacturer", model?.manufacturer);
      const partIds = modelPartsMap?.[modelId] || [];
      setSelectedPartIds(partIds);
    }
  };

  const assetType = form?.watch("asset_type");
  const origin = form?.watch("origin");
  const hasComponents = selectedPartIds?.length > 0;

  const relevantCategories = getRelevantPartCategories(assetType);

  const { data: availableParts } = useQuery({
    queryKey: ["parts-for-asset-type", relevantCategories],
    queryFn: () =>
      listParts({
        category__in: relevantCategories.join(","),
        status: "active",
      }),
    enabled: open && relevantCategories.length > 0,
  });

  const { data: existingLinkedParts } = useQuery({
    queryKey: ["asset-linked-parts", asset?.id],
    queryFn: async () => {
      const res = await api.get<{ data: any[] }>(
        `/api/assets/${asset?.id}/parts/`,
      );
      const items = res?.data || (res as any);
      return (Array.isArray(items) ? items : []).map(
        (ap: any) => ap?.part_id || ap?.part || ap?.id,
      );
    },
    enabled: !!asset?.id,
  });

  useEffect(() => {
    if (open && !isEditing) {
      form?.reset({
        asset_reference: "",
        asset_type: "fire_door",
        asset_category: "",
        fire_rating: "",
        origin: "new_installation",
        compliance_status: "not_inspected",
        manufacturer: "",
        model: "",
        installation_date: "",
        certification_number: "",
        warranty_expiry: "",
        last_service_date: "",
        service_interval_months: "",
        notes: "",
      });
      setSelectedPartIds([]);
      setManualOpen(false);
      setSelectedModelId("");
      setAssetImageFile(null);
      setAssetImagePreviewUrl((previewUrl) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        return null;
      });
      setUploadedAssetImage(null);

      let cancelled = false;
      (async () => {
        try {
          const refData = await getAssetReference();
          if (cancelled) return;
          form?.setValue("asset_reference", refData?.asset_reference || "", {
            shouldDirty: false,
            shouldTouch: false,
            shouldValidate: true,
          });
        } catch (err: any) {
          if (cancelled) return;
          console.error("Failed to fetch asset reference:", err);
          toast({
            title: "Error",
            description: "Failed to generate asset reference.",
            variant: "destructive",
          });
        }
      })();

      return () => {
        cancelled = true;
      };
    }
  }, [open, isEditing, form, toast]);

  useEffect(() => {
    if (!open) {
      setAssetImageFile(null);
      setAssetImagePreviewUrl((previewUrl) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        return null;
      });
      setUploadedAssetImage(null);
    }
  }, [open]);

  const handleAssetImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;

    setUploadedAssetImage(null);

    if (assetImagePreviewUrl) URL.revokeObjectURL(assetImagePreviewUrl);
    setAssetImagePreviewUrl(null);

    setAssetImageFile(file);
    if (file) {
      setAssetImagePreviewUrl(URL.createObjectURL(file));
    }

    // allow re-selecting same file
    e.target.value = "";
  };

  const removeAssetImage = () => {
    setAssetImageFile(null);
    setUploadedAssetImage(null);
    if (assetImagePreviewUrl) URL.revokeObjectURL(assetImagePreviewUrl);
    setAssetImagePreviewUrl(null);
  };

  useEffect(() => {
    if (existingLinkedParts) {
      setSelectedPartIds(existingLinkedParts);
    }
  }, [existingLinkedParts]);

  // Compute inherited details from selected parts
  const inheritedDetails = useMemo(() => {
    if (!availableParts || selectedPartIds?.length === 0) return null;
    const selected = availableParts?.filter((p) =>
      selectedPartIds?.includes(p?.id),
    );
    const fireRatings = [
      ...new Set(selected.map((p) => p?.fire_rating).filter(Boolean)),
    ];
    const manufacturers = [
      ...new Set(selected.map((p) => p?.manufacturer).filter(Boolean)),
    ];
    const certNumbers = [
      ...new Set(selected.map((p) => p?.certification_number).filter(Boolean)),
    ];
    return { fireRatings, manufacturers, certNumbers };
  }, [availableParts, selectedPartIds]);

  const getCategoryOptions = () => {
    switch (assetType) {
      case "fire_door":
        return DOOR_CATEGORIES;
      case "fire_damper":
        return DAMPER_CATEGORIES;
      default:
        return [{ value: "other", label: "Other" }];
    }
  };

  const togglePart = (partId: string) => {
    setSelectedPartIds((prev) =>
      prev.includes(partId)
        ? prev.filter((id) => id !== partId)
        : [...prev, partId],
    );
  };

  const onSubmit = async (data: AssetFormValues) => {
    setLoading(true);
    try {
      if (!isEditing && !assetImageFile && !uploadedAssetImage) {
        toast({
          title: "Asset image required",
          description: "Please upload an image of the asset to continue.",
          variant: "destructive",
        });
        return;
      }

      let assetImageId: string | null = null;
      if (assetImageFile && !uploadedAssetImage) {
        const uploaded = await uploadAndGetUrl(assetImageFile, "asset_image");
        setUploadedAssetImage({ id: uploaded.id, file_url: uploaded.file_url });
        assetImageId = uploaded.id;
      } else if (uploadedAssetImage) {
        assetImageId = uploadedAssetImage.id;
      }

      const payload: any = {
        asset_reference: data?.asset_reference,
        asset_type: data?.asset_type,
        asset_category: hasComponents ? null : data?.asset_category || null,
        fire_rating: hasComponents
          ? inheritedDetails?.fireRatings?.[0] || null
          : data?.fire_rating || null,
        origin: data?.origin,
        compliance_status: data?.compliance_status,
        manufacturer: hasComponents
          ? inheritedDetails?.manufacturers?.join(", ") || null
          : data?.manufacturer || null,
        model: hasComponents ? null : data?.model || null,
        installation_date: data?.installation_date || null,
        certification_number: hasComponents
          ? inheritedDetails?.certNumbers?.join(", ") || null
          : data?.certification_number || null,
        warranty_expiry: data?.warranty_expiry || null,
        last_service_date: data?.last_service_date || null,
        service_interval_months: data?.service_interval_months
          ? parseInt(data?.service_interval_months)
          : null,
        notes: data?.notes || null,
        floor: floorId,
        floor_plan_x:
          initialPosition?.x ??
          asset?.floor_plan_x ??
          asset?.position_x ??
          null,
        floor_plan_y:
          initialPosition?.y ??
          asset?.floor_plan_y ??
          asset?.position_y ??
          null,
        model_id:
          selectedModelId && selectedModelId !== "none"
            ? selectedModelId
            : null,
      };

      if (assetImageId) {
        payload.image_file = assetImageId;
      }

      let assetId = asset?.id;

      if (isEditing) {
        await updateAsset(asset?.id, payload);

        // Remove existing linked parts then re-add
        if (existingLinkedParts) {
          for (const partId of existingLinkedParts) {
            try {
              await removePartFromAsset(asset?.id, partId);
            } catch {}
          }
        }
        for (const partId of selectedPartIds) {
          await linkPartToAsset(asset?.id, partId);
        }

        toast({ title: "Asset updated successfully" });
      } else {
        const created = await createAsset(payload);
        assetId = created?.id;

        // Auto-set QR code URL
        const qrUrl = getAssetQrUrl(assetId);
        await updateAsset(assetId, { qr_code: qrUrl } as any);

        for (const partId of selectedPartIds) {
          await linkPartToAsset(assetId, partId);
        }
        toast({ title: "Asset created successfully" });
      }

      onSuccess();
      form?.reset();
    } catch (error: any) {
      const fieldErrors = error?.data;

      if (fieldErrors && typeof fieldErrors === "object") {
        Object.entries(fieldErrors).forEach(([field, messages]) => {
          form?.setError(field as keyof AssetFormValues, {
            type: "server",
            message: Array.isArray(messages)
              ? (messages[0] as string)
              : (messages as string),
          });
        });
      }

      toast({
        title: "Validation Error",
        description: error.message || "Please check the form for errors.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const categoryLabel = (cat: string) =>
    cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c?.toUpperCase());

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) stopScanner();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Asset" : "Tag Asset"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form?.handleSubmit(onSubmit)} className="space-y-4">
            {!isEditing && (
              <div className="grid grid-cols-2 gap-4">
                {/* Left side: Asset Image (mandatory when tagging/creating) */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Asset Image *</span>
                  </div>

                  <div className="mt-2 h-48">
                    {!assetImagePreviewUrl ? (
                      <label className="flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-lg cursor-pointer bg-muted/5 hover:bg-muted/10 border-muted-foreground/25 transition-colors">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                          <Upload className="w-8 h-8 mb-3 text-muted-foreground" />
                          <div className="mb-2 text-sm text-muted-foreground flex flex-col items-center space-y-1">
                            <span className="font-semibold text-foreground">
                              Click to upload
                            </span>
                            <span>Asset image</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            PNG, JPG, JPEG
                          </p>
                        </div>
                        <Input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAssetImageChange}
                        />
                      </label>
                    ) : (
                      <div className="relative w-full h-full rounded-lg overflow-hidden border group">
                        <img
                          src={assetImagePreviewUrl}
                          alt="Asset preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={removeAssetImage}
                            disabled={!assetImageFile && !uploadedAssetImage}
                          >
                            <X className="mr-2 h-4 w-4" />
                            Remove Image
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side: Inline QR Scanner */}
                <div className="space-y-2 flex flex-col">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Asset QR Code</span>
                  </div>
                  <div className="mt-2 flex-1 h-48">
                    {scanning ? (
                      <div className="space-y-2 h-full flex flex-col">
                        <div
                          id="asset-qr-reader"
                          className="w-full rounded-lg overflow-hidden flex-1 border bg-black"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full shrink-0"
                          onClick={stopScanner}
                        >
                          <X className="mr-2 h-4 w-4" />
                          Stop Scanner
                        </Button>
                      </div>
                    ) : (
                      <div
                        className="flex flex-col items-center justify-center w-full h-full border-2 border-dashed rounded-lg cursor-pointer bg-muted/5 hover:bg-muted/10 border-muted-foreground/25 transition-colors"
                        onClick={startScanner}
                      >
                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                          <QrCode className="w-8 h-8 mb-3 text-muted-foreground" />
                          <div className="mb-2 text-sm text-muted-foreground flex flex-col items-center space-y-1">
                            <span className="font-semibold text-foreground">
                              Click to scan
                            </span>
                            <span>QR code</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Assembly Selector */}
            {assetModels && assetModels?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Layers className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Assembly</span>
                </div>
                <Select
                  value={selectedModelId}
                  onValueChange={handleModelSelect}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an assembly (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None — manual entry</SelectItem>
                    {assetModels?.map((m: any) => (
                      <SelectItem key={m?.id} value={m?.id}>
                        {m?.part_name}
                        {m?.fire_rating ? ` • ${m?.fire_rating}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Selecting an assembly auto-fills type, rating, and components
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              {/* Asset Type */}
              <FormField
                control={form?.control}
                name="asset_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Asset Type *</FormLabel>
                    <Select
                      onValueChange={field?.onChange}
                      defaultValue={field?.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ASSET_TYPES.map((t) => (
                          <SelectItem key={t?.value} value={t?.value}>
                            {t?.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Asset Reference */}
              <FormField
                control={form?.control}
                name="asset_reference"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Asset Reference *</FormLabel>
                    <FormControl>
                      <Input placeholder="AST-001" {...field} disabled />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Origin & Compliance Status */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form?.control}
                name="origin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Asset Origin *</FormLabel>
                    <Select
                      onValueChange={field?.onChange}
                      defaultValue={field?.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="existing">Existing Asset</SelectItem>
                        <SelectItem value="new_installation">
                          New Installation
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form?.control}
                name="compliance_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Compliance Status *</FormLabel>
                    <Select
                      onValueChange={field?.onChange}
                      defaultValue={field?.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="not_inspected">
                          Not Inspected
                        </SelectItem>
                        <SelectItem value="compliant">Compliant</SelectItem>
                        <SelectItem value="non_compliant">
                          Non-Compliant
                        </SelectItem>
                        <SelectItem value="requires_inspection">
                          Requires Inspection
                        </SelectItem>
                        <SelectItem value="work_in_progress">
                          Work In Progress
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Installed Components */}
            {availableParts && availableParts?.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    Installed Components *
                  </span>
                  {selectedPartIds.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      ({selectedPartIds.length} selected)
                    </span>
                  )}
                </div>
                <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                  {availableParts?.map((part) => (
                    <label
                      key={part?.id}
                      className="flex items-start gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer transition-colors"
                    >
                      <Checkbox
                        checked={selectedPartIds.includes(part?.id)}
                        onCheckedChange={() => togglePart(part?.id)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">
                          {part?.part_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {[
                            categoryLabel(part?.category),
                            part?.manufacturer,
                            part?.fire_rating,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Inherited details summary */}
                {inheritedDetails && (
                  <div className="flex items-start gap-2 rounded-md bg-muted/50 p-3">
                    <Info className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p className="font-medium text-foreground">
                        Inherited from components:
                      </p>
                      {inheritedDetails?.fireRatings?.length > 0 && (
                        <p>
                          Fire Rating:{" "}
                          {inheritedDetails?.fireRatings?.join(", ")}
                        </p>
                      )}
                      {inheritedDetails?.manufacturers?.length > 0 && (
                        <p>
                          Manufacturer:{" "}
                          {inheritedDetails?.manufacturers?.join(", ")}
                        </p>
                      )}
                      {inheritedDetails?.certNumbers?.length > 0 && (
                        <p>
                          Certification:{" "}
                          {inheritedDetails?.certNumbers?.join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dates & service */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form?.control}
                name="installation_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {origin === "existing"
                        ? "Installation Date (approx.)"
                        : "Installation Date"}{" "}
                      *
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form?.control}
                name="warranty_expiry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Warranty Expiry *</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        min={new Date().toISOString().split("T")[0]}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form?.control}
                name="service_interval_months"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service Interval (months) *</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form?.control}
                name="last_service_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Service Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Manual Details — collapsible, shown when no components linked */}
            {!hasComponents && (
              <Collapsible open={manualOpen} onOpenChange={setManualOpen}>
                <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${manualOpen ? "rotate-90" : ""}`}
                  />
                  Manual Details
                  <span className="text-xs font-normal ml-1">
                    (no components linked)
                  </span>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-3">
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      "fire_door",
                      "fire_damper",
                      "fire_shutter",
                      "fire_curtain",
                    ].includes(assetType) && (
                      <FormField
                        control={form?.control}
                        name="fire_rating"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Fire Rating</FormLabel>
                            <FormControl>
                              <Input placeholder="Fire rating" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    <FormField
                      control={form?.control}
                      name="asset_category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select
                            onValueChange={field?.onChange}
                            defaultValue={field?.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {getCategoryOptions().map((c) => (
                                <SelectItem key={c?.value} value={c?.value}>
                                  {c?.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form?.control}
                      name="manufacturer"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Manufacturer</FormLabel>
                          <FormControl>
                            <Input placeholder="Manufacturer name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form?.control}
                      name="model"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Model</FormLabel>
                          <FormControl>
                            <Input placeholder="Model number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form?.control}
                    name="certification_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Certification No.</FormLabel>
                        <FormControl>
                          <Input placeholder="CERT-XXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Notes */}
            <FormField
              control={form?.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional notes..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                // disabled={loading || (!isEditing && !assetImageFile && !uploadedAssetImage)}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
