import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listSurveyFormFields,
  createSurveyFormField,
  deleteSurveyFormField,
} from "@/services/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Loader2, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { ASSET_TYPE_CONFIG, getAssetTypeLabel } from "@/lib/assetTypes";

const FIELD_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "condition", label: "Condition (dropdown)" },
  { value: "textarea", label: "Text Area" },
  { value: "checkbox", label: "Checkbox" },
];

export function SurveyFormFieldManager() {
  const queryClient = useQueryClient();
  const [selectedAssetType, setSelectedAssetType] = useState("fire_door");
  const [newField, setNewField] = useState({
    field_label: "",
    field_key: "",
    field_type: "text",
    section_name: "General",
    required: false,
  });

  const { data: fields, isLoading } = useQuery({
    queryKey: ["survey-form-fields", selectedAssetType],
    queryFn: async () => {
      const data = await listSurveyFormFields({ asset_type: selectedAssetType });
      return data as any[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const fieldKey = newField.field_key || newField.field_label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
      await createSurveyFormField({
        asset_type: selectedAssetType,
        field_name: fieldKey,
        field_type: newField.field_type,
        label: newField.field_label,
        is_required: newField.required,
        sort_order: (fields?.length || 0),
      } as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey-form-fields", selectedAssetType] });
      setNewField({ field_label: "", field_key: "", field_type: "text", section_name: "General", required: false });
      toast.success("Field added");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteSurveyFormField(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey-form-fields", selectedAssetType] });
      toast.success("Field removed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const assetTypes = Object.keys(ASSET_TYPE_CONFIG);

  // Group by section
  const sections: Record<string, typeof fields> = {};
  (fields || []).forEach(f => {
    if (!sections[f.section_name]) sections[f.section_name] = [];
    sections[f.section_name]!.push(f);
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Survey Form Builder</CardTitle>
          <CardDescription>
            Configure custom inspection fields per asset type. When custom fields are defined, they replace the default hardcoded form. Field responses are stored in the survey's checklist data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Asset Type</Label>
            <Select value={selectedAssetType} onValueChange={setSelectedAssetType}>
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {assetTypes.map(t => (
                  <SelectItem key={t} value={t}>{getAssetTypeLabel(t)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : (fields || []).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No custom fields configured for this asset type.</p>
              <p className="text-xs mt-1">The default inspection form will be used.</p>
            </div>
          ) : (
            Object.entries(sections).map(([sectionName, sectionFields]) => (
              <div key={sectionName} className="space-y-2">
                <h4 className="text-sm font-medium text-muted-foreground">{sectionName}</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8"></TableHead>
                      <TableHead>Label</TableHead>
                      <TableHead>Key</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Required</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(sectionFields || []).map(f => (
                      <TableRow key={f.id}>
                        <TableCell><GripVertical className="h-4 w-4 text-muted-foreground" /></TableCell>
                        <TableCell className="font-medium">{f.field_label}</TableCell>
                        <TableCell><code className="text-xs bg-muted px-1.5 py-0.5 rounded">{f.field_key}</code></TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{f.field_type}</Badge></TableCell>
                        <TableCell>{f.required ? <Badge variant="destructive" className="text-xs">Required</Badge> : <span className="text-muted-foreground text-xs">Optional</span>}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(f.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))
          )}

          <div className="border-t pt-4">
            <h4 className="text-sm font-medium mb-3">Add Field</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Label *</Label>
                <Input value={newField.field_label} onChange={e => setNewField(p => ({ ...p, field_label: e.target.value }))} placeholder="e.g. Damper Condition" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Field Key</Label>
                <Input value={newField.field_key} onChange={e => setNewField(p => ({ ...p, field_key: e.target.value }))} placeholder="Auto-generated from label" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Type</Label>
                <Select value={newField.field_type} onValueChange={v => setNewField(p => ({ ...p, field_type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FIELD_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Section</Label>
                <Input value={newField.section_name} onChange={e => setNewField(p => ({ ...p, section_name: e.target.value }))} placeholder="General" />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex items-center gap-2 pb-2">
                  <Checkbox
                    checked={newField.required}
                    onCheckedChange={c => setNewField(p => ({ ...p, required: !!c }))}
                  />
                  <Label className="text-xs">Required</Label>
                </div>
              </div>
              <div className="flex items-end">
                <Button onClick={() => addMutation.mutate()} disabled={!newField.field_label || addMutation.isPending} className="w-full">
                  <Plus className="h-4 w-4 mr-1" />Add Field
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
