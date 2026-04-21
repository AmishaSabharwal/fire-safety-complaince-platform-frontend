import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listChecklists,
  updateChecklist,
  listCustomChecklistItems,
  createCustomChecklistItem,
  deleteCustomChecklistItem,
} from "@/services/settings";
import { listComplianceProfiles, listOrganisationCompliance } from "@/services/compliance";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, Plus, Trash2, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  STANDARD_CHECKLISTS,
  getChecklistAssetTypes,
  type ChecklistDefinition,
} from "@/lib/inspectionChecklists";

export function ChecklistManager() {
  const queryClient = useQueryClient();

  const { data: enabledChecklists, isLoading } = useQuery({
    queryKey: ["inspection-checklists"],
    queryFn: async () => {
      const data = await listChecklists();
      return data as any[];
    },
  });

  const { data: customItems } = useQuery({
    queryKey: ["custom-checklist-items"],
    queryFn: async () => {
      const data = await listCustomChecklistItems();
      return data as any[];
    },
  });

  const { data: profiles = [], isLoading: loadingProfiles } = useQuery({
    queryKey: ["compliance-profiles"],
    queryFn: listComplianceProfiles,
  });

  const { data: orgCompliance = [], isLoading: loadingOrg } = useQuery({
    queryKey: ["organisation-compliance"],
    queryFn: listOrganisationCompliance,
  });

  const enabledCountryCodes = (() => {
    const enabledProfileIds = new Set(
      (orgCompliance as any[])
        .filter((oc) => Boolean((oc as any)?.enabled ?? (oc as any)?.is_active))
        .map((oc) => String((oc as any)?.compliance_profile ?? ""))
        .filter(Boolean),
    );

    const codes = new Set<string>();
    (profiles as any[]).forEach((p) => {
      const id = String((p as any)?.id ?? "");
      if (!id || !enabledProfileIds.has(id)) return;

      const raw =
        (p as any)?.country_code ??
        (p as any)?.country ??
        (p as any)?.countryCode ??
        (p as any)?.country_iso ??
        "";
      const cc = String(raw).trim().toUpperCase();
      if (cc) codes.add(cc);
    });

    return codes;
  })();

  const toggleMutation = useMutation({
    mutationFn: async ({ assetType, checklistCode, enabled }: { assetType: string; checklistCode: string; enabled: boolean }) => {
      const existing = enabledChecklists?.find(
        (c: any) => c.asset_type === assetType && c.checklist_code === checklistCode
      );
      if (existing) {
        await updateChecklist(existing.id, { enabled } as any);
      } else {
        // Create new checklist record via API
        await api.post('/api/settings/checklists/', { asset_type: assetType, checklist_code: checklistCode, enabled });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspection-checklists"] });
      toast.success("Checklist setting updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const addCustomMutation = useMutation({
    mutationFn: async (item: { asset_type: string; item_label: string; item_description: string; item_type: string }) => {
      await createCustomChecklistItem(item as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-checklist-items"] });
      toast.success("Custom item added");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteCustomMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteCustomChecklistItem(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-checklist-items"] });
      toast.success("Custom item removed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const isEnabled = (assetType: string, code: string) => {
    const record = enabledChecklists?.find(
      (c) => c.asset_type === assetType && c.checklist_code === code
    );
    return record ? record.enabled : true; // enabled by default
  };

  const assetTypes = getChecklistAssetTypes();

  if (isLoading || loadingProfiles || loadingOrg) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Inspection Checklists</h2>
        <p className="text-sm text-muted-foreground">
          Enable or disable standard inspection checklists per asset type. Add custom items as needed.
        </p>
      </div>

      {assetTypes.map(({ assetType, label }) => {
        const applicableChecklists = STANDARD_CHECKLISTS.filter((c) => c.assetTypes.includes(assetType)).filter((c) => {
          if (!c.country) return true;
          // Only show standards for enabled country profiles
          return enabledCountryCodes.has(String(c.country).toUpperCase());
        });
        const assetCustomItems = customItems?.filter((ci) => ci.asset_type === assetType) || [];

        return (
          <Card key={assetType}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{label}</CardTitle>
              <CardDescription>
                {applicableChecklists.length} standard checklist{applicableChecklists.length !== 1 ? "s" : ""} available
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {applicableChecklists.length > 0 ? (
                applicableChecklists.map((checklist) => (
                  <ChecklistToggle
                    key={checklist.code}
                    checklist={checklist}
                    assetType={assetType}
                    enabled={isEnabled(assetType, checklist.code)}
                    onToggle={(enabled) =>
                      toggleMutation.mutate({ assetType, checklistCode: checklist.code, enabled })
                    }
                  />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No standard checklists available for the enabled country profiles.
                </p>
              )}

              {/* Custom items section */}
              <div className="border-t pt-4 mt-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-medium">Custom Items</h4>
                    <p className="text-xs text-muted-foreground">
                      Additional inspection items specific to your organisation
                    </p>
                  </div>
                </div>

                {assetCustomItems.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {assetCustomItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-md border px-3 py-2"
                      >
                        <div>
                          <span className="text-sm">{item.item_label}</span>
                          {item.item_description && (
                            <p className="text-xs text-muted-foreground">{item.item_description}</p>
                          )}
                          <Badge variant="outline" className="text-[10px] mt-1">
                            {item.item_type.replace("_", "/")}
                          </Badge>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteCustomMutation.mutate(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <AddCustomItemForm
                  assetType={assetType}
                  onAdd={(item) => addCustomMutation.mutate(item)}
                />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function ChecklistToggle({
  checklist,
  assetType,
  enabled,
  onToggle,
}: {
  checklist: ChecklistDefinition;
  assetType: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}) {
  return (
    <Collapsible>
      <div className="flex items-center justify-between rounded-md border px-3 py-2">
        <CollapsibleTrigger className="flex items-center gap-2 text-left flex-1 min-w-0">
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{checklist.name}</p>
            <p className="text-xs text-muted-foreground truncate">{checklist.items.length} items</p>
          </div>
        </CollapsibleTrigger>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </div>
      <CollapsibleContent>
        <div className="ml-6 mt-1 space-y-1 pb-2">
          {checklist.items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 text-xs text-muted-foreground py-0.5">
              <Lock className="h-3 w-3 shrink-0" />
              <span>{item.label}</span>
              {item.regulatoryRef && (
                <Badge variant="outline" className="text-[9px] ml-auto shrink-0">
                  {item.regulatoryRef}
                </Badge>
              )}
            </div>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function AddCustomItemForm({
  assetType,
  onAdd,
}: {
  assetType: string;
  onAdd: (item: { asset_type: string; item_label: string; item_description: string; item_type: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("pass_fail");

  const handleSubmit = () => {
    if (!label.trim()) return;
    onAdd({ asset_type: assetType, item_label: label.trim(), item_description: description.trim(), item_type: type });
    setLabel("");
    setDescription("");
    setType("pass_fail");
    setOpen(false);
  };

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5 mr-1" />
        Add Custom Item
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div>
        <Label className="text-xs">Label</Label>
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Fire escape route clearance"
          className="mt-1"
        />
      </div>
      <div>
        <Label className="text-xs">Description (optional)</Label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Additional guidance for the surveyor"
          className="mt-1"
        />
      </div>
      <div>
        <Label className="text-xs">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="mt-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pass_fail">Pass / Fail</SelectItem>
            <SelectItem value="condition">Condition</SelectItem>
            <SelectItem value="text">Text</SelectItem>
            <SelectItem value="number">Number</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={handleSubmit} disabled={!label.trim()}>Add</Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}
