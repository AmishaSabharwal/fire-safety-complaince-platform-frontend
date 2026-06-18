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
import { createAsset, getAssetReference, updateAsset } from "@/services/assets";
import { uploadAndGetUrl } from "@/services/files";
import { api } from "@/lib/api";
import { getAssetQrUrl } from "@/lib/assetQr";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ChevronRight, QrCode, Camera, X, Upload } from "lucide-react";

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

const assetSchema = z.object({
  asset_reference: z.string().min(1, "Asset reference is required"),
  asset_type: z.string().optional(),
  origin: z.enum(["existing", "new_installation"]),
  compliance_status: z.enum([
    "compliant",
    "non_compliant",
    "requires_inspection",
    "not_inspected",
    "work_in_progress",
  ]),
  installation_date: z.string().optional(),
  warranty_expiry: z.string().optional(),
  last_service_date: z.string().optional(),
  service_interval_months: z.string().optional(),
  notes: z.string().optional(),
  manual_details: z.record(z.any()).optional(),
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
  const [manualOpen, setManualOpen] = useState(false);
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
      origin: asset?.origin || "new_installation",
      compliance_status: asset?.compliance_status || "not_inspected",
      installation_date: asset?.installation_date || "",
      warranty_expiry: asset?.warranty_expiry || "",
      last_service_date: asset?.last_service_date || "",
      service_interval_months: asset?.service_interval_months?.toString() || "",
      notes: asset?.notes || "",
      manual_details: asset?.manual_details || {},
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

  const assetType = form?.watch("asset_type");
  const origin = form?.watch("origin");

  const { data: assetSchemas } = useQuery({
    queryKey: ["asset-schemas"],
    queryFn: async () => {
      const res = await api.get<{ data: Record<string, { fields: any[] }> }>(
        "/api/assets/schemas/",
      );
      return res?.data || (res as any);
    },
    enabled: open,
  });

  useEffect(() => {
    if (open && !isEditing) {
      form?.reset({
        asset_reference: "",
        asset_type: "fire_door",
        origin: "new_installation",
        compliance_status: "not_inspected",
        installation_date: "",
        warranty_expiry: "",
        last_service_date: "",
        service_interval_months: "",
        notes: "",
        manual_details: {},
      });
      setManualOpen(false);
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
    if (assetType && assetSchemas) {
      const schemaFields = assetSchemas[assetType]?.fields || [];
      const validKeys = new Set(schemaFields.map((f: any) => f.key));
      const currentDetails = form.getValues("manual_details") || {};
      const cleanedDetails: Record<string, any> = {};

      let hasChanged = false;
      Object.entries(currentDetails).map(([key, val]) => {
        if (validKeys.has(key)) {
          cleanedDetails[key] = val;
        } else {
          hasChanged = true;
        }
        return null;
      });

      schemaFields.map((field: any) => {
        if (cleanedDetails[field.key] === undefined) {
          cleanedDetails[field.key] = field.type === "boolean" ? false : "";
          hasChanged = true;
        }
        return null;
      });

      if (hasChanged) {
        form.setValue("manual_details", cleanedDetails, { shouldDirty: true });
      }
    }
  }, [assetType, assetSchemas, form]);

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
        origin: data?.origin,
        compliance_status: data?.compliance_status,
        installation_date: data?.installation_date || null,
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
        model_id: null,
        manual_details: data?.manual_details || null,
      };

      if (assetImageId) {
        payload.image_file = assetImageId;
      }

      let assetId = asset?.id;

      if (isEditing) {
        await updateAsset(asset?.id, payload);
        toast({ title: "Asset updated successfully" });
      } else {
        const created = await createAsset(payload);
        assetId = created?.id;

        // Auto-set QR code URL
        const qrUrl = getAssetQrUrl(assetId);
        await updateAsset(assetId, { qr_code: qrUrl } as any);
        toast({ title: "Asset created successfully" });
      }

      onSuccess();
      form?.reset();
    } catch (error: any) {
      const fieldErrors = error?.data;

      if (fieldErrors && typeof fieldErrors === "object") {
        Object.entries(fieldErrors).map(([field, messages]) => {
          form?.setError(field as keyof AssetFormValues, {
            type: "server",
            message: Array.isArray(messages)
              ? (messages[0] as string)
              : (messages as string),
          });
          return null;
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

            {/* Manual Details — collapsible */}
            <Collapsible open={manualOpen} onOpenChange={setManualOpen}>
              <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                <ChevronRight
                  className={`h-4 w-4 transition-transform ${manualOpen ? "rotate-90" : ""}`}
                />
                Manual Details
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 pt-3">
                {assetSchemas?.[assetType]?.fields &&
                  assetSchemas[assetType].fields.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Technical Parameters (
                        {ASSET_TYPES.find((t) => t.value === assetType)?.label})
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        {assetSchemas[assetType].fields.map((field: any) => {
                          if (field.type === "choice") {
                            return (
                              <FormField
                                key={field.key}
                                control={form.control}
                                name={`manual_details.${field.key}`}
                                render={({ field: formField }) => (
                                  <FormItem>
                                    <FormLabel>
                                      {field.label}
                                      {field.required && " *"}
                                    </FormLabel>
                                    <Select
                                      onValueChange={formField.onChange}
                                      value={formField.value ?? ""}
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue
                                            placeholder={`Select ${field.label.toLowerCase()}`}
                                          />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        {field.options?.map((opt: string) => (
                                          <SelectItem key={opt} value={opt}>
                                            {opt}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            );
                          }

                          if (field.type === "boolean") {
                            return (
                              <FormField
                                key={field.key}
                                control={form.control}
                                name={`manual_details.${field.key}`}
                                render={({ field: formField }) => (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 col-span-2">
                                    <FormControl>
                                      <Checkbox
                                        checked={!!formField.value}
                                        onCheckedChange={formField.onChange}
                                      />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                      <FormLabel>{field.label}</FormLabel>
                                    </div>
                                  </FormItem>
                                )}
                              />
                            );
                          }

                          if (field.type === "textarea") {
                            return (
                              <FormField
                                key={field.key}
                                control={form.control}
                                name={`manual_details.${field.key}`}
                                render={({ field: formField }) => (
                                  <FormItem className="col-span-2">
                                    <FormLabel>
                                      {field.label}
                                      {field.required && " *"}
                                    </FormLabel>
                                    <FormControl>
                                      <Textarea
                                        placeholder={field.label}
                                        {...formField}
                                        value={formField.value ?? ""}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            );
                          }

                          if (field.type === "number") {
                            return (
                              <FormField
                                key={field.key}
                                control={form.control}
                                name={`manual_details.${field.key}`}
                                render={({ field: formField }) => (
                                  <FormItem>
                                    <FormLabel>
                                      {field.label}
                                      {field.required && " *"}
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        placeholder={field.label}
                                        {...formField}
                                        value={formField.value ?? ""}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          formField.onChange(
                                            val === "" ? "" : Number(val),
                                          );
                                        }}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            );
                          }

                          return (
                            <FormField
                              key={field.key}
                              control={form.control}
                              name={`manual_details.${field.key}`}
                              render={({ field: formField }) => (
                                <FormItem>
                                  <FormLabel>
                                    {field.label}
                                    {field.required && " *"}
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder={field.label}
                                      {...formField}
                                      value={formField.value ?? ""}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
              </CollapsibleContent>
            </Collapsible>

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
