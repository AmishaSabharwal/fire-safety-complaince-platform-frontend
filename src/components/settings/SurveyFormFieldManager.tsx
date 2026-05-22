import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listSurveyFormFields,
  createSurveyFormField,
  deleteSurveyFormField,
  updateSurveyFormField,
} from "@/services/settings";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Trash2,
  Loader2,
  GripVertical,
  ArrowDownToLine,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { ASSET_TYPE_CONFIG, getAssetTypeLabel } from "@/lib/assetTypes";
import {
  SurveyFormSection,
  FormField as PreviewField,
} from "@/components/surveys/SurveyFormSection";
import {
  isSubFormNameTaken,
  listSubFormTemplates,
  makeSubFormId,
  upsertSubFormTemplate,
  type SubFormTemplate,
} from "@/lib/subforms";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const FIELD_TYPES = [
  { value: "text", label: "Text" },
  { value: "textarea", label: "Text Area" },
  { value: "condition", label: "Select" },
  { value: "radio", label: "Radio Button" },
  { value: "date", label: "Date" },
  { value: "datetime", label: "Datetime" },
  { value: "file", label: "File Upload" },
  { value: "subform", label: "Sub-Form" },
  { value: "number", label: "Number" },
  { value: "checkbox", label: "Checkbox" },
] as const;

const PALETTE_ITEMS = [
  { value: "text", label: "Text Field", supported: true },
  { value: "textarea", label: "Text Area", supported: true },
  { value: "condition", label: "Select", supported: true },
  { value: "radio", label: "Radio Button", supported: true },
  { value: "checkbox", label: "Checkbox", supported: true },
  { value: "date", label: "Date", supported: true },
  { value: "datetime", label: "Datetime", supported: true },
  { value: "file", label: "File Upload", supported: true },
  { value: "subform", label: "Sub-Form", supported: true },
] as const;

type RawField = any;
type NormalizedField = {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: string;
  required: boolean;
  sectionName: string;
  sortOrder: number;
  options?: string[];
  raw: RawField;
};

type FieldDraft = Partial<{
  label: string;
  fieldKey: string;
  fieldType: string;
  required: boolean;
  optionsText: string;
  subformTemplateId: string;
}>;

function toSnakeKey(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/^_+|_+$/g, "");
}

function ensureUniqueKey(baseKey: string, existing: Set<string>) {
  const clean = baseKey || "field";
  if (!existing.has(clean)) return clean;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${clean}_${i}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `${clean}_${Date.now()}`;
}

export function SurveyFormFieldManager() {
  const queryClient = useQueryClient();
  const [selectedAssetType, setSelectedAssetType] = useState("fire_door");
  const [order, setOrder] = useState<string[]>([]);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<Record<string, any>>({});
  const [showPreview, setShowPreview] = useState(false);
  const [draftById, setDraftById] = useState<Record<string, FieldDraft>>({});
  const [saveMode, setSaveMode] = useState<"form" | "subform">("form");
  const [subformName, setSubformName] = useState("");
  const [subforms, setSubforms] = useState<SubFormTemplate[]>(() =>
    listSubFormTemplates(),
  );

  const { data: fields, isLoading } = useQuery({
    queryKey: ["survey-form-fields", selectedAssetType],
    queryFn: async () => {
      const data = await listSurveyFormFields({
        asset_type: selectedAssetType,
      });
      return data as any[];
    },
  });

  const normalizedFields: NormalizedField[] = useMemo(() => {
    const raw = (fields || []) as RawField[];
    return raw
      .map((f, idx) => {
        const id = String(f.id ?? f.pk ?? `${idx}`);
        const fieldKey = String(
          f.field_key ?? f.field_name ?? f.fieldKey ?? "",
        );
        const label = String(
          f.field_label ?? f.label ?? f.fieldLabel ?? fieldKey,
        );
        const fieldType = String(f.field_type ?? f.fieldType ?? "text");
        const required = Boolean(
          f.required ?? f.is_required ?? f.isRequired ?? false,
        );
        const sectionName = String(
          f.section_name ?? f.sectionName ?? "General",
        );
        const sortOrder = Number.isFinite(Number(f.sort_order))
          ? Number(f.sort_order)
          : idx;
        const rawOptions = f.options ?? f.field_options;
        const options = Array.isArray(rawOptions)
          ? rawOptions.map((o: any) => String(o)).filter(Boolean)
          : typeof rawOptions === "string"
            ? rawOptions
                .split(",")
                .map((s: string) => s.trim())
                .filter(Boolean)
            : rawOptions && typeof rawOptions === "object"
              ? Array.isArray((rawOptions as any).values)
                ? (rawOptions as any).values
                    .map((o: any) => String(o))
                    .filter(Boolean)
                : typeof (rawOptions as any).templateId === "string"
                  ? [String((rawOptions as any).templateId)]
                  : undefined
              : undefined;
        return {
          id,
          fieldKey,
          label,
          fieldType,
          required,
          sectionName,
          sortOrder,
          options,
          raw: f,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [fields]);

  const fieldsById = useMemo(() => {
    const map = new Map<string, NormalizedField>();
    normalizedFields.forEach((f) => map.set(f.id, f));
    return map;
  }, [normalizedFields]);

  useEffect(() => {
    setOrder(normalizedFields.map((f) => f.id));
    setDragOverId(null);
    setPreviewData({});
    setDraftById({});
    setSubformName("");
    setSaveMode("form");
  }, [selectedAssetType, normalizedFields]);

  const createMutation = useMutation({
    mutationFn: async (vars: {
      payload: Record<string, any>;
      silent?: boolean;
    }) => {
      return createSurveyFormField(vars.payload as any) as any;
    },
    onSuccess: (_created, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["survey-form-fields", selectedAssetType],
      });
      if (!vars?.silent) {
        toast.success("Field added");
      }
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Record<string, any>;
    }) => {
      await updateSurveyFormField(id, data as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["survey-form-fields", selectedAssetType],
      });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteSurveyFormField(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["survey-form-fields", selectedAssetType],
      });
      toast.success("Field removed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const reorderMutation = useMutation({
    mutationFn: async (newOrder: string[]) => {
      // Persist order by patching each row's `sort_order`
      for (let i = 0; i < newOrder.length; i++) {
        const id = newOrder[i]!;
        await updateSurveyFormField(id, { sort_order: i });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["survey-form-fields", selectedAssetType],
      });
      toast.success("Order updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const assetTypes = Object.keys(ASSET_TYPE_CONFIG);

  const existingKeys = useMemo(
    () => new Set(normalizedFields.map((f) => f.fieldKey)),
    [normalizedFields],
  );

  const currentOrder = useMemo(() => {
    return (order.length ? order : normalizedFields.map((f) => f.id)).filter(
      Boolean,
    );
  }, [order, normalizedFields]);

  const isKeyUnique = (candidate: string, id: string) => {
    const c = candidate.trim();
    if (!c) return false;
    for (const f of normalizedFields) {
      if (f.id === id) continue;
      if (f.fieldKey === c) return false;
    }
    return true;
  };

  const setDraft = (id: string, patch: FieldDraft) => {
    setDraftById((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }));
  };

  const commitDraft = async (id: string) => {
    const base = fieldsById.get(id);
    const draft = draftById[id];
    if (!base || !draft) return;

    const update: Record<string, any> = {};

    if (typeof draft.label === "string") {
      const next = draft.label.trim();
      if (next && next !== base.label) {
        update.label = next;
        update.field_label = next;
      }
    }

    if (typeof draft.fieldKey === "string") {
      const next = toSnakeKey(draft.fieldKey);
      if (next && next !== base.fieldKey) {
        if (!isKeyUnique(next, id)) {
          toast.error("Field key must be unique");
          setDraft(id, { fieldKey: base.fieldKey });
        } else {
          update.field_name = next;
          update.field_key = next;
        }
      }
    }

    if (typeof draft.fieldType === "string") {
      const next = draft.fieldType;
      if (next && next !== base.fieldType) {
        update.field_type = next;
      }
    }

    if (
      typeof draft.required === "boolean" &&
      draft.required !== base.required
    ) {
      update.is_required = draft.required;
      update.required = draft.required;
    }

    if (typeof draft.optionsText === "string") {
      const options = draft.optionsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const current = (base.options || []).join(", ");
      const next = options.join(", ");
      if (next !== current) {
        update.options = options;
        update.field_options = options;
      }
    }

    if (typeof draft.subformTemplateId === "string") {
      const next = draft.subformTemplateId.trim();
      const current = (base.options || [])[0] || "";
      if (next && next !== current) {
        update.options = [next];
        update.field_options = [next];
      }
    }

    if (Object.keys(update).length === 0) return;

    await updateMutation.mutateAsync({ id, data: update });
    setDraftById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const saveFormMutation = useMutation({
    mutationFn: async () => {
      // 1) Flush any pending inline edits (even if user didn't blur)
      for (const id of Object.keys(draftById)) {
        await commitDraft(id);
      }
      // 2) Persist a clean sequential sort_order for the selected asset type
      for (let i = 0; i < currentOrder.length; i++) {
        const id = currentOrder[i]!;
        await updateSurveyFormField(id, { sort_order: i });
      }

      // 3) Optionally save this form as a reusable Sub-Form template (local persisted)
      if (saveMode === "subform") {
        const name = subformName.trim();
        if (!name) {
          throw new Error("Sub-Form name is required");
        }
        if (isSubFormNameTaken(name)) {
          throw new Error("A Sub-Form with this name already exists");
        }

        const fieldsForTemplate = currentOrder
          .map((id) => fieldsById.get(id))
          .filter(Boolean)
          .map((f) => ({
            fieldKey: f!.fieldKey,
            label: f!.label,
            fieldType: f!.fieldType,
            required: f!.required,
            sectionName: f!.sectionName,
            options: f!.options,
          }));

        const template: SubFormTemplate = {
          id: makeSubFormId(name),
          name,
          createdAt: new Date().toISOString(),
          assetType: selectedAssetType,
          fields: fieldsForTemplate,
          order: fieldsForTemplate.map((f) => f.fieldKey),
        };

        const next = upsertSubFormTemplate(template);
        setSubforms(next);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["survey-form-fields", selectedAssetType],
      });
      if (saveMode === "subform") {
        toast.success(`Saved Sub-Form: ${subformName.trim()}`);
        setSubformName("");
        setSaveMode("form");
      } else {
        toast.success(`Saved form for ${getAssetTypeLabel(selectedAssetType)}`);
      }
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleCreate = async (
    override?: Partial<{
      field_label: string;
      field_key: string;
      field_type: string;
      section_name: string;
      required: boolean;
    }>,
    options?: { insertAtIndex?: number; silent?: boolean },
  ) => {
    const merged = {
      field_label: "",
      field_key: "",
      field_type: "text",
      section_name: "General",
      required: false,
      ...(override || {}),
    };
    const label = merged.field_label.trim();
    if (!label) {
      toast.error("Label is required");
      return;
    }

    if (merged.field_type === "subform" && subforms.length === 0) {
      toast.error("Save a Sub-Form first to use it in other forms");
      return;
    }

    const baseKey = merged.field_key.trim() || toSnakeKey(label);
    const uniqueKey = ensureUniqueKey(baseKey, existingKeys);
    const payload = {
      asset_type: selectedAssetType,
      // send both naming variants; backend may use either
      field_name: uniqueKey,
      field_key: uniqueKey,
      label,
      field_label: label,
      field_type: merged.field_type,
      required: merged.required,
      is_required: merged.required,
      section_name: merged.section_name || "General",
      sort_order: options?.insertAtIndex ?? normalizedFields.length,
      options:
        merged.field_type === "radio"
          ? ["Yes", "No"]
          : merged.field_type === "subform" && subforms.length > 0
            ? [subforms[0]!.id]
            : undefined,
      field_options:
        merged.field_type === "radio"
          ? ["Yes", "No"]
          : merged.field_type === "subform" && subforms.length > 0
            ? [subforms[0]!.id]
            : undefined,
    };

    const created: any = await createMutation.mutateAsync({
      payload,
      silent: options?.silent,
    });
    const createdId = String(created?.id ?? created?.pk ?? "");
    if (!createdId) return;

    // If the field is created via drag drop, merge it into the current visual order immediately
    // and then persist a clean 0..N-1 `sort_order` sequence.
    if (typeof options?.insertAtIndex === "number") {
      const insertAt = Math.max(
        0,
        Math.min(options.insertAtIndex, currentOrder.length),
      );
      const next = [...currentOrder];
      next.splice(insertAt, 0, createdId);
      setOrder(next);
      reorderMutation.mutate(next);
    }
  };

  const parseDragData = (e: React.DragEvent) => {
    const raw =
      e.dataTransfer.getData("application/json") ||
      e.dataTransfer.getData("text/plain");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  const onCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const data = parseDragData(e);
    if (!data || data.kind !== "palette") return;

    const paletteItem = PALETTE_ITEMS.find((p) => p.value === data.fieldType);
    if (!paletteItem || !paletteItem.supported) {
      toast.error("This field type is not supported yet");
      return;
    }

    const label = paletteItem.label;
    handleCreate({
      field_type: paletteItem.value as any,
      field_label: label,
      field_key: "",
    });
  };

  const onRowDrop = (targetId: string, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);

    const data = parseDragData(e);
    if (!data) return;

    if (data.kind === "palette") {
      const paletteItem = PALETTE_ITEMS.find((p) => p.value === data.fieldType);
      if (!paletteItem || !paletteItem.supported) {
        toast.error("This field type is not supported yet");
        return;
      }
      const label = paletteItem.label;
      const insertIndex = currentOrder.indexOf(targetId);
      // Insert at the drop position and persist sort_order so SurveyExecution renders the same order.
      handleCreate(
        {
          field_type: paletteItem.value as any,
          field_label: label,
          field_key: "",
        },
        {
          insertAtIndex: insertIndex < 0 ? currentOrder.length : insertIndex,
          silent: true,
        },
      ).then(() => {
        toast.success("Field added");
      });
      return;
    }

    if (data.kind === "field") {
      const draggedId = String(data.id);
      if (!draggedId || draggedId === targetId) return;
      const from = currentOrder.indexOf(draggedId);
      const to = currentOrder.indexOf(targetId);
      if (from < 0 || to < 0) return;

      const next = [...currentOrder];
      next.splice(from, 1);
      next.splice(to, 0, draggedId);
      setOrder(next);
      reorderMutation.mutate(next);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle>Survey Form Builder</CardTitle>
              <CardDescription>
                Configure custom inspection fields per asset type. When custom
                fields are defined, they replace the default hardcoded form.
                Field responses are stored in the survey's checklist data.
              </CardDescription>
            </div>
            <div className="shrink-0 space-y-2">
              <div className="flex items-center justify-end gap-3">
                <RadioGroup
                  value={saveMode}
                  onValueChange={(v) => setSaveMode(v as any)}
                  className="flex items-center gap-3"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="form" id="save-mode-form" />
                    <Label
                      htmlFor="save-mode-form"
                      className="text-xs text-muted-foreground"
                    >
                      Form
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="subform" id="save-mode-subform" />
                    <Label
                      htmlFor="save-mode-subform"
                      className="text-xs text-muted-foreground"
                    >
                      Sub-Form
                    </Label>
                  </div>
                </RadioGroup>

                <Button
                  onClick={() => saveFormMutation.mutate()}
                  disabled={
                    isLoading ||
                    saveFormMutation.isPending ||
                    updateMutation.isPending ||
                    reorderMutation.isPending ||
                    createMutation.isPending
                  }
                >
                  {saveFormMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save
                </Button>
              </div>
              {saveMode === "subform" ? (
                <Input
                  value={subformName}
                  onChange={(e) => setSubformName(e.target.value)}
                  placeholder="Sub-Form name"
                  className="h-8 w-[260px] ml-auto"
                />
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Asset Type</Label>
            <Select
              value={selectedAssetType}
              onValueChange={setSelectedAssetType}
            >
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {assetTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {getAssetTypeLabel(t)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
            {/* Palette */}
            <div className="border rounded-lg p-4 h-fit">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium">Fields</h3>
                <span className="text-xs text-muted-foreground">
                  Drag to add
                </span>
              </div>
              <div className="space-y-2">
                {PALETTE_ITEMS.map((item) => (
                  <div
                    key={item.value}
                    draggable={item.supported}
                    onDragStart={(e) => {
                      if (!item.supported) return;
                      e.dataTransfer.setData(
                        "application/json",
                        JSON.stringify({
                          kind: "palette",
                          fieldType: item.value,
                        }),
                      );
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    className={[
                      "flex items-center justify-between rounded-md px-3 py-2 border bg-background select-none",
                      item.supported
                        ? "cursor-grab hover:bg-muted/50"
                        : "opacity-50 cursor-not-allowed",
                    ].join(" ")}
                    title={
                      item.supported ? "Drag into the form" : "Coming soon"
                    }
                  >
                    <span className="text-sm">{item.label}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={!item.supported}
                      onClick={() => {
                        if (!item.supported) return;
                        handleCreate({
                          field_type: item.value as any,
                          field_label: item.label,
                          field_key: "",
                        });
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-4 text-xs text-muted-foreground">
                Tip: you can also click{" "}
                <Plus className="inline h-3 w-3 align-[-2px]" /> to add.
              </div>
            </div>

            {/* Canvas */}
            <div
              className={[
                "border rounded-lg min-h-[260px] p-4",
                "transition-colors",
              ].join(" ")}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
              }}
              onDrop={onCanvasDrop}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-medium">Form</h3>
                  <p className="text-xs text-muted-foreground">
                    Drop fields here, then reorder by dragging
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <ArrowDownToLine className="h-4 w-4" />
                  <span>Drop zone</span>
                </div>
              </div>

              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : normalizedFields.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
                  <p className="text-sm">
                    No custom fields configured for this asset type.
                  </p>
                  <p className="text-xs mt-1">
                    Drag a field from the left to get started.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead>Label</TableHead>
                      <TableHead>Key</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Required</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentOrder.map((id) => {
                      const f = fieldsById.get(id);
                      if (!f) return null;
                      const isOver = dragOverId === f.id;
                      const draft = draftById[f.id] || {};
                      const labelValue =
                        typeof draft.label === "string" ? draft.label : f.label;
                      const keyValue =
                        typeof draft.fieldKey === "string"
                          ? draft.fieldKey
                          : f.fieldKey;
                      const typeValue =
                        typeof draft.fieldType === "string"
                          ? draft.fieldType
                          : f.fieldType;
                      const requiredValue =
                        typeof draft.required === "boolean"
                          ? draft.required
                          : f.required;
                      const isSubForm = typeValue === "subform";
                      const showOptions =
                        typeValue === "radio" || typeValue === "condition";
                      const optionsValue =
                        typeof draft.optionsText === "string"
                          ? draft.optionsText
                          : (f.options || []).join(", ");
                      const selectedSubformId =
                        typeof draft.subformTemplateId === "string"
                          ? draft.subformTemplateId
                          : (f.options || [])[0] || "";
                      return (
                        <TableRow
                          key={f.id}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (dragOverId !== f.id) setDragOverId(f.id);
                          }}
                          onDragLeave={() => {
                            if (dragOverId === f.id) setDragOverId(null);
                          }}
                          onDrop={(e) => onRowDrop(f.id, e)}
                          className={isOver ? "bg-muted/50" : undefined}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <div
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    "application/json",
                                    JSON.stringify({ kind: "field", id: f.id }),
                                  );
                                  e.dataTransfer.effectAllowed = "move";
                                }}
                                className="cursor-grab active:cursor-grabbing"
                                title="Drag to reorder"
                              >
                                <GripVertical className="h-4 w-4" />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            <Input
                              value={labelValue}
                              className="h-8"
                              onChange={(e) =>
                                setDraft(f.id, { label: e.target.value })
                              }
                              onBlur={() => commitDraft(f.id)}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={keyValue}
                              className="h-8 font-mono text-xs"
                              onChange={(e) =>
                                setDraft(f.id, { fieldKey: e.target.value })
                              }
                              onBlur={() => commitDraft(f.id)}
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={
                                FIELD_TYPES.some((t) => t.value === typeValue)
                                  ? (typeValue as any)
                                  : "text"
                              }
                              onValueChange={(v) => {
                                setDraft(f.id, { fieldType: v });
                                updateMutation
                                  .mutateAsync({
                                    id: f.id,
                                    data: { field_type: v },
                                  })
                                  .catch(() => {});
                                if (
                                  v === "radio" &&
                                  (!f.options || f.options.length === 0)
                                ) {
                                  updateMutation
                                    .mutateAsync({
                                      id: f.id,
                                      data: {
                                        options: ["Yes", "No"],
                                        field_options: ["Yes", "No"],
                                      },
                                    })
                                    .catch(() => {});
                                  setDraft(f.id, { optionsText: "Yes, No" });
                                }
                                if (v === "subform" && subforms.length > 0) {
                                  const first = subforms[0]!.id;
                                  updateMutation
                                    .mutateAsync({
                                      id: f.id,
                                      data: {
                                        options: [first],
                                        field_options: [first],
                                      },
                                    })
                                    .catch(() => {});
                                  setDraft(f.id, { subformTemplateId: first });
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 w-44">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {FIELD_TYPES.map((t) => (
                                  <SelectItem key={t.value} value={t.value}>
                                    {t.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {isSubForm ? (
                              <Select
                                value={selectedSubformId}
                                onValueChange={(v) => {
                                  setDraft(f.id, { subformTemplateId: v });
                                  updateMutation
                                    .mutateAsync({
                                      id: f.id,
                                      data: {
                                        options: [v],
                                        field_options: [v],
                                      },
                                    })
                                    .catch(() => {});
                                }}
                              >
                                <SelectTrigger className="h-8 mt-2 w-64">
                                  <SelectValue
                                    placeholder={
                                      subforms.length
                                        ? "Select sub-form"
                                        : "No sub-forms saved"
                                    }
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  {subforms.map((sf) => (
                                    <SelectItem key={sf.id} value={sf.id}>
                                      {sf.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : showOptions ? (
                              <Input
                                value={optionsValue}
                                className="h-8 mt-2 text-xs"
                                placeholder="Options (comma-separated)"
                                onChange={(e) =>
                                  setDraft(f.id, {
                                    optionsText: e.target.value,
                                  })
                                }
                                onBlur={() => commitDraft(f.id)}
                              />
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <Checkbox
                              checked={!!requiredValue}
                              onCheckedChange={(c) => {
                                const next = !!c;
                                setDraft(f.id, { required: next });
                                updateMutation
                                  .mutateAsync({
                                    id: f.id,
                                    data: { is_required: next, required: next },
                                  })
                                  .catch(() => {});
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteMutation.mutate(f.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>

          {/* Preview / Complete */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium">Preview</h3>
                <p className="text-xs text-muted-foreground">
                  Fill the fields here to verify behavior. This does not submit
                  anything.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPreview((p) => !p)}
                >
                  {showPreview ? "Hide" : "Show"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewData({})}
                  disabled={!showPreview}
                >
                  Clear
                </Button>
              </div>
            </div>

            {showPreview ? (
              <div className="mt-4 space-y-4">
                {(() => {
                  const bySection: Record<string, PreviewField[]> = {};
                  currentOrder.forEach((id) => {
                    const f = fieldsById.get(id);
                    if (!f) return;
                    if (!bySection[f.sectionName])
                      bySection[f.sectionName] = [];
                    const draft = draftById[f.id] || {};
                    const previewType =
                      typeof draft.fieldType === "string"
                        ? draft.fieldType
                        : f.fieldType;
                    const previewOptions =
                      previewType === "subform" &&
                      typeof draft.subformTemplateId === "string"
                        ? [draft.subformTemplateId]
                        : previewType === "radio" || previewType === "condition"
                          ? typeof draft.optionsText === "string"
                            ? draft.optionsText
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean)
                            : f.options
                          : f.options;
                    bySection[f.sectionName].push({
                      name: f.fieldKey,
                      label: f.label,
                      type: (previewType || "text") as any,
                      required: f.required,
                      options: previewOptions,
                    });
                  });

                  return Object.entries(bySection).map(
                    ([sectionName, sectionFields]) => (
                      <SurveyFormSection
                        key={sectionName}
                        title={sectionName}
                        fields={sectionFields}
                        formData={previewData}
                        onChange={(k, v) =>
                          setPreviewData((p) => ({ ...p, [k]: v }))
                        }
                      />
                    ),
                  );
                })()}

                <div className="rounded-md bg-muted p-3">
                  <div className="text-xs font-medium mb-2">Preview Values</div>
                  <pre className="text-xs whitespace-pre-wrap break-words">
                    {JSON.stringify(previewData, null, 2)}
                  </pre>
                </div>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
