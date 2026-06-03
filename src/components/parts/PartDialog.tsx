import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  createPart,
  updatePart,
  listParts,
  listPartComponents,
  addPartComponent,
  removePartComponent,
  validatePart,
} from "@/services/parts";
import { uploadAndGetUrl } from "@/services/files";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = [
  { value: "door_closer", label: "Door Closer" },
  { value: "hinge", label: "Hinge" },
  { value: "seal", label: "Seal" },
  { value: "glass_panel", label: "Glass Panel" },
  { value: "frame", label: "Frame" },
  { value: "ironmongery", label: "Ironmongery" },
  { value: "other", label: "Other" },
];

const ASSET_TYPES = [
  { value: "fire_door", label: "Fire Door" },
  { value: "fire_damper", label: "Fire Damper" },
  { value: "fire_shutter", label: "Fire Shutter" },
  { value: "aov", label: "AOV (Smoke Vent)" },
  { value: "fire_curtain", label: "Fire Curtain" },
  { value: "smoke_vent", label: "Smoke Vent" },
  { value: "dry_riser", label: "Dry Riser" },
  { value: "emergency_lighting", label: "Emergency Lighting" },
  { value: "other", label: "Other" },
];

interface PartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  part?: any;
}

export const PartDialog = ({
  open,
  onOpenChange,
  onSuccess,
  part,
}: PartDialogProps) => {
  const { toast } = useToast();
  const isEdit = !!part;

  const [form, setForm] = useState({
    part_name: "",
    part_number: "",
    category: "other",
    manufacturer: "",
    description: "",
    status: "active",
    fire_rating: "",
    certification_number: "",
    is_assembly: false,
    asset_type: "fire_door",
  });

  const [selectedChildIds, setSelectedChildIds] = useState<string[]>([]);
  const [specFile, setSpecFile] = useState<File | null>(null);
  const [guideFile, setGuideFile] = useState<File | null>(null);
  const [datasheetFile, setDatasheetFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const validationTimers = useRef<Record<string, number>>({});

  // Fetch available child parts (non-assembly, active)
  const { data: availableParts } = useQuery({
    queryKey: ["parts-for-assembly-picker"],
    queryFn: () => listParts({ is_assembly: false, status: "active" }),
    enabled: open,
  });

  // Fetch existing child parts when editing an assembly
  const { data: existingChildren } = useQuery({
    queryKey: ["part-components-for-edit", part?.id],
    queryFn: async () => {
      const components = await listPartComponents(part.id);
      return components.map((r: any) => r.child_part_id || r.child_part);
    },
    enabled: !!part?.id && open,
  });

  useEffect(() => {
    if (part) {
      setForm({
        part_name: part.part_name || "",
        part_number: part.part_number || "",
        category: part.category || "other",
        manufacturer: part.manufacturer || "",
        description: part.description || "",
        status: part.status || "active",
        fire_rating: part.fire_rating || "",
        certification_number: part.certification_number || "",
        is_assembly: part.is_assembly || false,
        asset_type: part.asset_type || "fire_door",
      });
    } else {
      setForm({
        part_name: "",
        part_number: "",
        category: "other",
        manufacturer: "",
        description: "",
        status: "active",
        fire_rating: "",
        certification_number: "",
        is_assembly: false,
        asset_type: "fire_door",
      });
      setSelectedChildIds([]);
    }
    setSpecFile(null);
    setGuideFile(null);
    setDatasheetFile(null);
    setErrors({});
  }, [part, open]);

  useEffect(() => {
    const timers = validationTimers.current;

    return () => {
      Object.values(timers).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
    };
  }, []);

  useEffect(() => {
    if (existingChildren) {
      setSelectedChildIds(existingChildren);
    }
  }, [existingChildren]);

  const mutation = useMutation({
    mutationFn: async () => {
      const urls: Record<string, string> = {};
      if (specFile) {
        const res = await uploadAndGetUrl(specFile, "document");
        urls.spec_doc_url = res.file_url;
      }
      if (guideFile) {
        const res = await uploadAndGetUrl(guideFile, "document");
        urls.installation_guide_url = res.file_url;
      }
      if (datasheetFile) {
        const res = await uploadAndGetUrl(datasheetFile, "document");
        urls.datasheet_url = res.file_url;
      }

      const payload: any = {
        part_name: form.part_name.trim(),
        part_number: form.part_number.trim(),
        category: form.category,
        manufacturer: form.manufacturer.trim(),
        description: form.description || null,
        status: form.status,
        fire_rating: form.fire_rating.trim(),
        certification_number: form.certification_number.trim(),
        is_assembly: form.is_assembly,
        asset_type: form.is_assembly ? form.asset_type : null,
        ...urls,
      };

      let partId: string;

      if (isEdit) {
        await updatePart(part.id, payload);
        partId = part.id;
      } else {
        const created = await createPart(payload);
        partId = created.id;
      }

      // Manage child components for assemblies
      if (form.is_assembly) {
        // Remove existing links
        if (existingChildren) {
          const existingComponents = await listPartComponents(partId);
          for (const comp of existingComponents) {
            try {
              await removePartComponent(partId, comp.id);
            } catch {}
          }
        }
        // Insert new links
        for (const childId of selectedChildIds) {
          await addPartComponent(partId, childId);
        }
      }
    },
    onSuccess: () => {
      setErrors({});
      toast({ title: isEdit ? "Part updated" : "Part added" });
      onSuccess();
    },
    onError: (err: any) => {
      const backendErrors =
        err?.data && typeof err.data === "object" ? err.data : {};
      const nextErrors: Record<string, string> = {};

      Object.entries(backendErrors).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          nextErrors[key] = value[0];
        } else if (typeof value === "string") {
          nextErrors[key] = value;
        }
      });

      setErrors(nextErrors);
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const getBackendErrorMessage = (err: any, key: string) => {
    const backendErrors =
      err?.data && typeof err.data === "object" ? err.data : {};
    const value = backendErrors[key];

    if (Array.isArray(value)) return value[0];
    if (typeof value === "string") return value;
    return "";
  };

  const validateField = (key: string, value: string | boolean) => {
    window.clearTimeout(validationTimers.current[key]);

    validationTimers.current[key] = window.setTimeout(async () => {
      const payload: Record<string, string | boolean> = { [key]: value };

      if (isEdit && part?.id) {
        payload.id = part.id;
      }

      try {
        await validatePart(payload as any);
        setErrors((prev) => {
          if (!prev[key]) return prev;
          const next = { ...prev };
          delete next[key];
          return next;
        });
      } catch (err: any) {
        const message = getBackendErrorMessage(err, key);

        if (!message) return;

        setErrors((prev) => ({ ...prev, [key]: message }));
      }
    }, 250);
  };

  const set = (key: string, value: string | boolean) => {
    setForm((f) => ({ ...f, [key]: value }));
    validateField(key, value);
  };

  const categoryLabel = (cat: string) =>
    cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Part" : "Add Part"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Assembly toggle */}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label className="text-sm font-medium">Assembly</Label>
              <p className="text-xs text-muted-foreground">
                Groups sub-components as a template
              </p>
            </div>
            <Switch
              checked={form.is_assembly}
              onCheckedChange={(v) => set("is_assembly", v)}
            />
          </div>

          {/* Asset type for assemblies */}
          {form.is_assembly && (
            <div>
              <Label>
                Asset Type <span>*</span>
              </Label>
              <Select
                value={form.asset_type}
                onValueChange={(v) => set("asset_type", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSET_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.asset_type && (
                <p className="text-sm text-destructive mt-1">
                  {errors.asset_type}
                </p>
              )}
            </div>
          )}

          <div>
            <Label>
              Part Name <span>*</span>
            </Label>
            <Input
              value={form.part_name}
              onChange={(e) => set("part_name", e.target.value)}
            />
            {errors.part_name && (
              <p className="text-sm text-destructive mt-1">
                {errors.part_name}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>
                Part Number <span>*</span>
              </Label>
              <Input
                value={form.part_number}
                onChange={(e) => set("part_number", e.target.value)}
              />
              {errors.part_number && (
                <p className="text-sm text-destructive mt-1">
                  {errors.part_number}
                </p>
              )}
            </div>
            <div>
              <Label>
                Category <span>*</span>
              </Label>
              <Select
                value={form.category}
                onValueChange={(v) => set("category", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-sm text-destructive mt-1">
                  {errors.category}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>
                Manufacturer <span>*</span>
              </Label>
              <Input
                value={form.manufacturer}
                onChange={(e) => set("manufacturer", e.target.value)}
              />
              {errors.manufacturer && (
                <p className="text-sm text-destructive mt-1">
                  {errors.manufacturer}
                </p>
              )}
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => set("status", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="discontinued">Discontinued</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-destructive mt-1">{errors.status}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>
                Fire Rating <span>*</span>
              </Label>
              <Input
                value={form.fire_rating}
                onChange={(e) => set("fire_rating", e.target.value)}
                placeholder="e.g. FD30, FD60, FD90"
              />
              {errors.fire_rating && (
                <p className="text-sm text-destructive mt-1">
                  {errors.fire_rating}
                </p>
              )}
            </div>
            <div>
              <Label>
                Certification Number <span>*</span>
              </Label>
              <Input
                value={form.certification_number}
                onChange={(e) => set("certification_number", e.target.value)}
              />
              {errors.certification_number && (
                <p className="text-sm text-destructive mt-1">
                  {errors.certification_number}
                </p>
              )}
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>

          {/* Sub-component picker for assemblies */}
          {form.is_assembly && availableParts && availableParts.length > 0 && (
            <div className="space-y-2">
              <Label>Sub-Components</Label>
              <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                {availableParts.map((p: any) => (
                  <label
                    key={p.id}
                    className="flex items-start gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer transition-colors"
                  >
                    <Checkbox
                      checked={selectedChildIds.includes(p.id)}
                      onCheckedChange={() => {
                        setSelectedChildIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id],
                        );
                      }}
                      className="mt-0.5"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-tight">
                        {p.part_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          categoryLabel(p.category),
                          p.manufacturer,
                          p.fire_rating,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <Label>Spec Sheet</Label>
            <Input
              type="file"
              onChange={(e) => setSpecFile(e.target.files?.[0] || null)}
            />
          </div>
          <div>
            <Label>Installation Guide</Label>
            <Input
              type="file"
              onChange={(e) => setGuideFile(e.target.files?.[0] || null)}
            />
          </div>
          <div>
            <Label>Datasheet</Label>
            <Input
              type="file"
              onChange={(e) => setDatasheetFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={!form.part_name || mutation.isPending}
          >
            {mutation.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            {isEdit ? "Update" : "Add Part"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
