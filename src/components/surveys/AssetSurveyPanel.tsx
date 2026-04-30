import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAsset, getAssetSurveyHistory } from "@/services/assets";
import { getSurvey, submitSurvey, updateSurveyDraft, saveAiSurveyResults, fetchAiSurveyResults } from "@/services/surveys";
import { listChecklists, listCustomChecklistItems } from "@/services/settings";
import { listOrganisationCompliance } from "@/services/compliance";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { SurveyFormSection } from "./SurveyFormSection";
// import { DefectSelector } from "./DefectSelector";
// import { PhotoCapture } from "./PhotoCapture";
import { ChecklistSection } from "./ChecklistSection";
import { Save, CheckCircle2, Loader2, AlertTriangle, Building2, Clock, Calendar, Users } from "lucide-react";
import { toast } from "sonner";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import { getChecklistsForAssetType, type ChecklistItem } from "@/lib/inspectionChecklists";
import { COMPLIANCE_PROFILES } from "@/lib/complianceProfiles";
import { evaluateGapCompliance, type GapMeasurements } from "@/lib/complianceRules";

const doorConditionFields = [
  { name: "door_leaf_condition", label: "Door Leaf", type: "condition" as const },
  { name: "frame_assembly_condition", label: "Frame Assembly", type: "condition" as const },
  { name: "glass_panel_condition", label: "Glass Panel", type: "condition" as const },
  { name: "smoke_seals_condition", label: "Smoke Seals", type: "condition" as const },
];

const hingesFields = [
  { name: "hinges_type", label: "Hinges Type", type: "text" as const },
  { name: "hinges_count", label: "Hinges Count", type: "number" as const },
  { name: "hinges_condition", label: "Hinges Condition", type: "condition" as const },
];

const hardwareFields = [
  { name: "door_closer_type", label: "Closer Type", type: "text" as const },
  { name: "door_closer_operation", label: "Closer Operation", type: "condition" as const },
  { name: "locks_handles_condition", label: "Locks & Handles", type: "condition" as const },
  { name: "ironmongery_condition", label: "Ironmongery", type: "condition" as const },
];

const gapFields = [
  { name: "gap_head_mm", label: "Head Gap (mm)", type: "number" as const },
  { name: "gap_left_mm", label: "Left Gap (mm)", type: "number" as const },
  { name: "gap_right_mm", label: "Right Gap (mm)", type: "number" as const },
  { name: "gap_bottom_mm", label: "Bottom Gap (mm)", type: "number" as const },
];

const genericConditionFields = [
  { name: "overall_notes", label: "Condition Assessment", type: "textarea" as const },
];

const notesFields = [
  { name: "overall_notes", label: "Overall Notes", type: "textarea" as const },
];

interface AssetSurveyPanelProps {
  assetId: string;
  buildingSurveyId: string;
  existingSurveyId?: string;
  onComplete: () => void;
  onClose: () => void;
  onDraftSaved?: () => void;
}

export function AssetSurveyPanel({
  assetId,
  buildingSurveyId,
  existingSurveyId,
  onComplete,
  onClose,
  onDraftSaved,
}: AssetSurveyPanelProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [checklistData, setChecklistData] = useState<Record<string, Record<string, string>>>({});
  const [surveyId, setSurveyId] = useState<string | null>(existingSurveyId || null);
  const [activeTab, setActiveTab] = useState("inspection");
  const [editableRectification, setEditableRectification] = useState<Record<string, string>>({});
  const [editableSOR, setEditableSOR] = useState<Record<string, string>>({});
  const [aiResultsData, setAiResultsData] = useState<Record<string, any>>({});
  const [aiResultsByItem, setAiResultsByItem] = useState<Record<string, any>>({});

  const { data: asset } = useQuery({
    queryKey: ["asset", assetId],
    queryFn: () => getAsset(assetId),
  });

  const { data: existingSurvey, isLoading: loadingSurvey } = useQuery({
    queryKey: ["asset-survey", assetId, buildingSurveyId],
    queryFn: async () => {
      try {
        if (existingSurveyId) {
          return await getSurvey(existingSurveyId);
        }

        const history = await getAssetSurveyHistory(assetId);
        const linkedSurvey = history?.find(
          (s: any) => String(s?.building_survey) === String(buildingSurveyId)
        );
        if (linkedSurvey?.id) {
          return await getSurvey(linkedSurvey?.id);
        }
        return null;
      } catch {
        return null;
      }
    },
  });

  // Temporarily disabled until Defects/Photos sections are re-enabled.
  // const { data: surveyDefects } = useQuery({
  //   queryKey: ["survey-defects", surveyId],
  //   queryFn: async () => {
  //     if (!surveyId) return [];
  //     const survey = await getSurvey(surveyId);
  //     return (survey as any)?.defects || [];
  //   },
  //   enabled: !!surveyId,
  // });

  // const { data: surveyPhotos } = useQuery({
  //   queryKey: ["survey-photos", surveyId],
  //   queryFn: async () => {
  //     if (!surveyId) return [];
  //     return listSurveyPhotos(surveyId);
  //   },
  //   enabled: !!surveyId,
  // });

  // Fetch enabled checklists from settings
  const { data: enabledChecklists } = useQuery({
    queryKey: ["inspection-checklists", asset?.asset_type],
    queryFn: () => listChecklists(),
    enabled: !!asset,
  });

  // Fetch custom checklist items
  const { data: customItems } = useQuery({
    queryKey: ["custom-checklist-items", asset?.asset_type],
    queryFn: () => listCustomChecklistItems({ asset_type: asset!.asset_type }),
    enabled: !!asset,
  });

  // Fetch active compliance profiles
  const { data: activeProfiles } = useQuery({
    queryKey: ["active-compliance-profiles"],
    queryFn: () => listOrganisationCompliance(),
  });

  // Merge standard + custom checklists
  const activeChecklists = useMemo(() => {
    if (!asset) return [];
    const standardDefs = getChecklistsForAssetType(asset?.asset_type);

    return standardDefs
      .filter((def) => {
        // Respect per-checklist enable/disable from settings
        const record = enabledChecklists?.find((c: any) => c.checklist_code === def.code);
        return record ? record.enabled : true;
      })
      .map((def) => {
        const extras: ChecklistItem[] = (customItems || [])
          .filter((ci: any) => ci?.checklist_code === def?.code || ci?.checklist_code === "custom" || !ci?.checklist_code)
          .map((ci: any) => ({
            id: `custom_${ci?.id}`,
            label: ci?.item_label || ci?.label,
            description: ci?.item_description || ci?.description || "",
            type: (ci?.item_type || "boolean") as ChecklistItem["type"],
          }));
        return { ...def, customItems: extras };
      });
  }, [asset, enabledChecklists, customItems]);

  // Build a lookup so saved AI results can be mapped back to the correct checklist item
  // even if the backend stores checklist_item as a label string.
  const checklistKeyLookup = useMemo(() => {
    const byLabel = new Map<string, string>();
    const validIds = new Set<string>();

    activeChecklists.forEach((cl: any) => {
      (cl?.items || []).forEach((it: any) => {
        if (!it?.id) return;
        validIds.add(String(it.id));
        if (it?.label) byLabel.set(String(it.label).trim(), String(it.id));
      });
      (cl?.customItems || []).forEach((it: any) => {
        if (!it?.id) return;
        validIds.add(String(it.id));
        if (it?.label) byLabel.set(String(it.label).trim(), String(it.id));
      });
    });

    return { byLabel, validIds };
  }, [activeChecklists]);

  const handleAiResult = (itemId: string, result: any) => {
    setAiResultsData((prev) => ({ ...prev, [itemId]: result }));
  };

  const buildAiPayload = () => {
    const items: any[] = [];

    Object.entries(aiResultsData).forEach(([itemId, data]) => {
      const result = data?.analysis_result;
      if (!result) return;

      // Only checked rectification lines
      const rectification = editableRectification[itemId]
        ? editableRectification[itemId].split("\n").filter(Boolean)
        : [];

      // Only checked SOR ids — resolve back to full objects
      const selectedSorIds = editableSOR[itemId]
        ? editableSOR[itemId].split("\n").filter(Boolean)
        : [];

      const sor = Array.isArray(result?.SOR)
        ? result.SOR.filter((s: any) => selectedSorIds.includes(s?.id ?? ""))
        : [];

      // Skip items with nothing selected
      if (rectification?.length === 0 && sor?.length === 0) return;

      const imageUrl = data?.image_url;

      items?.push({ 
        id: data?.id,
        checklist_item: data?.label || itemId, 
        rectification, 
        sor 
      });
    });

    return { items };
  };

  useEffect(() => {
    if (existingSurvey) {
      setSurveyId(existingSurvey?.id);
      const inspData = existingSurvey?.inspection_data || existingSurvey || {};
      const gapData = existingSurvey?.gap_measurements || existingSurvey || {};
      setFormData({
        door_leaf_condition: inspData?.door_leaf_condition || "",
        frame_assembly_condition: inspData?.frame_assembly_condition || "",
        glass_panel_condition: inspData?.glass_panel_condition || "",
        smoke_seals_condition: inspData?.smoke_seals_condition || "",
        hinges_type: inspData?.hinges_type || "",
        hinges_count: inspData?.hinges_count || "",
        hinges_condition: inspData?.hinges_condition || "",
        door_closer_type: inspData?.door_closer_type || "",
        door_closer_operation: inspData?.door_closer_operation || "",
        locks_handles_condition: inspData?.locks_handles_condition || "",
        ironmongery_condition: inspData?.ironmongery_condition || "",
        gap_head_mm: gapData?.gap_head_mm || "",
        gap_left_mm: gapData?.gap_left_mm || "",
        gap_right_mm: gapData?.gap_right_mm || "",
        gap_bottom_mm: gapData?.gap_bottom_mm || "",
        overall_notes: existingSurvey?.overall_notes || existingSurvey?.notes || "",
      });
      // Load existing checklist data
      if (existingSurvey?.checklist_data && typeof existingSurvey?.checklist_data === "object") {
        setChecklistData(existingSurvey?.checklist_data as Record<string, Record<string, string>>);
      }
    }
  }, [existingSurvey]);

  const isFireDoor = asset?.asset_type === "fire_door";
  const isSurveyLocked = !!existingSurvey && ["submitted", "under_review", "approved"].includes(existingSurvey.status);

  const saveMutation = useMutation({
    mutationFn: async (complete: boolean) => {
      const payload: Record<string, any> = {
        checklist_data: checklistData,
        overall_notes: formData?.overall_notes || null,
      };

      if (isFireDoor) {
        payload.door_leaf_condition = formData?.door_leaf_condition || null;
        payload.frame_assembly_condition = formData?.frame_assembly_condition || null;
        payload.glass_panel_condition = formData?.glass_panel_condition || null;
        payload.smoke_seals_condition = formData?.smoke_seals_condition || null;
        payload.hinges_type = formData?.hinges_type || null;
        payload.hinges_count = formData?.hinges_count ? parseInt(formData?.hinges_count, 10) : null;
        payload.hinges_condition = formData?.hinges_condition || null;
        payload.door_closer_type = formData?.door_closer_type || null;
        payload.door_closer_operation = formData?.door_closer_operation || null;
        payload.locks_handles_condition = formData?.locks_handles_condition || null;
        payload.ironmongery_condition = formData?.ironmongery_condition || null;
        payload.gap_head_mm = formData?.gap_head_mm ? parseFloat(formData?.gap_head_mm) : null;
        payload.gap_left_mm = formData?.gap_left_mm ? parseFloat(formData?.gap_left_mm) : null;
        payload.gap_right_mm = formData?.gap_right_mm ? parseFloat(formData?.gap_right_mm) : null;
        payload.gap_bottom_mm = formData?.gap_bottom_mm ? parseFloat(formData?.gap_bottom_mm) : null;
      }

      if (surveyId) {
        if (complete) {
          await submitSurvey(surveyId, payload);
        } else {
          await updateSurveyDraft(surveyId, payload);
        }

        // Always save AI results if we have any, ensuring individual defect saves persist
        const aiPayload = buildAiPayload();
        if (aiPayload.items.length > 0) {
          await saveAiSurveyResults(surveyId, aiPayload);
        }

        return surveyId;
      }

      throw new Error(
        "Survey record was not found for this asset. Please refresh the page and reopen the asset survey."
      );
    },

    onSuccess: (newSurveyId, complete) => {
      setSurveyId(newSurveyId);
      queryClient.invalidateQueries({ queryKey: ["asset-survey", assetId, buildingSurveyId] });
      queryClient.invalidateQueries({ queryKey: ["building-survey", buildingSurveyId] });
      queryClient.invalidateQueries({ queryKey: ["ai-survey-results", newSurveyId] });

      if (complete) {
        toast.success("Asset survey completed");
        onComplete();
        onClose();
      } else {
        toast.success("Survey saved");
        if (onDraftSaved) onDraftSaved();
        onClose();
      }
    },
    onError: (error: any) => {
      toast.error("Failed to save: " + error?.data?.checklist_data || error?.message);
    },
  });

  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleChecklistChange = (checklistCode: string, itemId: string, value: string) => {
    setChecklistData((prev) => ({
      ...prev,
      [checklistCode]: {
        ...(prev[checklistCode] || {}),
        [itemId]: value,
      },
    }));
  };

  const { data: aiSurveyResults } = useQuery({
    queryKey: ["ai-survey-results", surveyId],
    queryFn: () => fetchAiSurveyResults(surveyId!),
    enabled: !!surveyId,
  });

  useEffect(() => {
    if (!aiSurveyResults) return;

    const mapped: Record<string, any> = {};

    aiSurveyResults.forEach((item) => {
      // Prefer stable item id keys, but support legacy rows where checklist_item was stored as the label.
      const rawKey = String(item.checklist_item || "").trim();
      const resolvedKey =
        checklistKeyLookup.validIds.has(rawKey)
          ? rawKey
          : (checklistKeyLookup.byLabel.get(rawKey) || rawKey);

      mapped[resolvedKey] = {
        analysis_result: {
          Rectification: item.rectification,
          SOR: item.sor,
        },
        image_url: item.image_url,
      };
    });

    setAiResultsByItem(mapped);
  }, [aiSurveyResults, checklistKeyLookup]);

  const checklistSelection = useMemo(() => {
    const checklists = activeChecklists || [];
    const totalItems = checklists.reduce((sum, c: any) => {
      return sum + (c?.items?.length || 0) + (c?.customItems?.length || 0);
    }, 0);
    const hasChecklists = totalItems > 0;

    const answeredCount = checklists.reduce((sum, c: any) => {
      const code = String(c?.code ?? "");
      const section = (code && checklistData?.[code]) ? checklistData[code] : {};
      const items = [...(c?.items || []), ...(c?.customItems || [])] as any[];
      const answeredInSection = items.filter((it) => {
        const id = String(it?.id ?? "");
        const v = id ? section?.[id] : "";
        return typeof v === "string" && v.trim() !== "";
      }).length;
      return sum + answeredInSection;
    }, 0);

    const allAnswered = !hasChecklists || answeredCount >= totalItems;

    return { totalItems, hasChecklists, answeredCount, allAnswered };
  }, [activeChecklists, checklistData]);

  const disableComplete = isSurveyLocked || saveMutation?.isPending || (checklistSelection.hasChecklists && !checklistSelection.allAnswered);

  if (loadingSurvey) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const assetInfoContext = asset ? {
    code: asset.asset_reference || "N/A",
    type: asset.asset_type || "Unknown",
    label: asset.name || "",
    status: asset.compliance_status || "Unknown"
  } : undefined;

  return (
    <div className="mt-4 space-y-4">
      {asset && (
        <div className="space-y-4">
          {/* Top Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="bg-primary/5">{getAssetTypeLabel(asset?.asset_type)}</Badge>
            {asset?.fire_rating && <Badge variant="outline">{asset?.fire_rating}</Badge>}
            <Badge
              variant={
                asset?.compliance_status === "compliant"
                  ? "default"
                  : asset?.compliance_status === "non_compliant"
                    ? "destructive"
                    : "secondary"
              }
            >
              {asset?.compliance_status?.replace(/_/g, " ")}
            </Badge>

            {/* Building Badge moved here */}
            <Badge variant="secondary" className="bg-muted font-normal flex items-center gap-1.5">
              <Building2 className="h-3 w-3" />
              {asset.building_name}
            </Badge>
          </div>

          {/* Informative Asset Card */}
          <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
            <div className="bg-muted/50 px-4 py-2 border-b flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Property & Contract Information
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">{asset.asset_reference}</span>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground font-bold uppercase flex items-center gap-1">
                  Last Service Date
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {asset.last_service_date
                    ? new Date(asset.last_service_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                    : "Never Serviced"}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground font-bold uppercase flex items-center gap-1">
                  Client / Contract
                </p>
                <p className="text-sm font-semibold text-foreground">{asset.customer_name || "N/A"}</p>
              </div>

              <div className="space-y-1 border-t pt-3">
                <p className="text-[10px] text-muted-foreground font-bold uppercase flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Inspection Interval
                </p>
                <p className="text-sm font-semibold">Every {asset.service_interval_months || 6} Months</p>
              </div>

              <div className="space-y-1 border-t pt-3">
                <p className="text-[10px] text-muted-foreground font-bold uppercase flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Survey Started
                </p>
                <p className="text-sm font-semibold text-primary">
                  {existingSurvey?.created_at
                    ? new Date(existingSurvey.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                    : "New Session"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}


      <Tabs value={activeTab} onValueChange={setActiveTab}>

        <TabsContent value="inspection" className="space-y-4 mt-4">
          {/* Standard & custom checklists */}
          {activeChecklists?.map((checklist) => (
            <div key={checklist?.code} className="space-y-4">
              <ChecklistSection
                onSaveDraft={() => saveMutation.mutate(false)}
                defect_id={checklist?.code}
                title={checklist?.name}
                description={checklist?.description}
                category={checklist?.assetTypes?.join(", ") || checklist?.description}
                items={checklist?.items}
                values={(checklistData[checklist?.code] || {}) as Record<string, "pass" | "fail" | "na" | "">}
                onChange={(itemId, value) => handleChecklistChange(checklist?.code, itemId, value)}
                disabled={isSurveyLocked}
                editableRectification={editableRectification}
                setEditableRectification={setEditableRectification}
                editableSOR={editableSOR}
                setEditableSOR={setEditableSOR}
                onAiResult={handleAiResult}
                aiResultsFromParent={aiResultsByItem}
                assetInfo={assetInfoContext}
                surveyId={surveyId}
              />
              {checklist?.customItems && checklist?.customItems?.length > 0 && (
                <ChecklistSection
                  onSaveDraft={() => saveMutation.mutate(false)}
                  title={`${checklist?.name} — Custom Items`}
                  items={checklist?.customItems}
                  values={(checklistData[checklist?.code] || {}) as Record<string, "pass" | "fail" | "na" | "">}
                  onChange={(itemId, value) => handleChecklistChange(checklist?.code, itemId, value)}
                  disabled={isSurveyLocked}
                  editableRectification={editableRectification}
                  setEditableRectification={setEditableRectification}
                  editableSOR={editableSOR}
                  setEditableSOR={setEditableSOR}
                  onAiResult={handleAiResult}
                  aiResultsFromParent={aiResultsByItem}
                  assetInfo={assetInfoContext}
                  isCustom
                  surveyId={surveyId}
                />
              )}
            </div>
          ))}

          {/* Legacy condition fields */}
          {isFireDoor ? (
            <>
              <SurveyFormSection title="Door Condition" fields={doorConditionFields} formData={formData} onChange={handleFieldChange} disabled={isSurveyLocked} />
              <SurveyFormSection title="Hinges" fields={hingesFields} formData={formData} onChange={handleFieldChange} disabled={isSurveyLocked} />
              <SurveyFormSection title="Hardware" fields={hardwareFields} formData={formData} onChange={handleFieldChange} disabled={isSurveyLocked} />
              <SurveyFormSection title="Gap Measurements" fields={gapFields} formData={formData} onChange={handleFieldChange} disabled={isSurveyLocked} />

              {/* Gap compliance warnings */}
              {(() => {
                const gaps: GapMeasurements = {
                  gap_head_mm: formData?.gap_head_mm ? parseFloat(formData?.gap_head_mm) : null,
                  gap_left_mm: formData?.gap_left_mm ? parseFloat(formData?.gap_left_mm) : null,
                  gap_right_mm: formData?.gap_right_mm ? parseFloat(formData?.gap_right_mm) : null,
                  gap_bottom_mm: formData?.gap_bottom_mm ? parseFloat(formData?.gap_bottom_mm) : null,
                };
                const hasGaps = Object.values(gaps).some((v) => v != null);
                if (!hasGaps || !activeProfiles?.length) return null;

                const warnings: { country: string; violations: { label: string; measured: number; limit: number }[] }[] = [];
                activeProfiles.forEach((oc: any) => {
                  const profile = COMPLIANCE_PROFILES.find((p) => p.country_code === oc?.compliance_profiles?.country_code);
                  if (!profile || !profile?.compliance_rules?.auto_flag_gaps) return;
                  const tolerances = profile?.gap_tolerances?.fire_door;
                  if (!tolerances) return;
                  const result = evaluateGapCompliance(gaps, tolerances);
                  if (result?.violations?.length > 0) {
                    warnings?.push({
                      country: `${profile?.flag} ${profile?.country_name}`,
                      violations: result?.violations.map((v) => ({ label: v?.label, measured: v?.measured, limit: v?.limit })),
                    });
                  }
                });

                if (warnings?.length === 0) return null;

                return (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                      <AlertTriangle className="h-4 w-4" />
                      Gap Compliance Warnings
                    </div>
                    {warnings?.map((w) => (
                      <div key={w?.country} className="space-y-1">
                        <p className="text-xs font-medium">{w?.country}</p>
                        {w?.violations.map((v, i) => (
                          <p key={i} className="text-xs text-destructive">
                            {v?.label}: {v?.measured}mm exceeds {v?.limit}mm limit
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })()}

              <SurveyFormSection title="Notes" fields={notesFields} formData={formData} onChange={handleFieldChange} disabled={isSurveyLocked} />
            </>
          ) : (
            <SurveyFormSection title="Condition Assessment" fields={genericConditionFields} formData={formData} onChange={handleFieldChange} disabled={isSurveyLocked} />
          )}
        </TabsContent>

        {/* <TabsContent value="defects" className="mt-4">
          {surveyId ? (
            <DefectSelector surveyId={surveyId} existingDefects={surveyDefects || []} />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>Save the inspection first to add defects</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="photos" className="mt-4">
          {surveyId ? (
            <PhotoCapture surveyId={surveyId} photos={surveyPhotos || []} />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>Save the inspection first to add photos</p>
            </div>
          )}
        </TabsContent> */}
      </Tabs>

      <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => saveMutation?.mutate(false)}
          disabled={isSurveyLocked || saveMutation?.isPending}
        >
          {saveMutation?.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Draft
        </Button>
        <Button
          className="flex-1"
          onClick={() => saveMutation?.mutate(true)}
          disabled={disableComplete}
        >
          {saveMutation?.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4 mr-2" />
          )}
          Complete
        </Button>
      </div>
      {checklistSelection.hasChecklists && !checklistSelection.allAnswered && (
        <p className="text-xs text-muted-foreground">
          Mark all checklist items (tick, cross, or minus) to enable completing ({checklistSelection.answeredCount}/{checklistSelection.totalItems}).
        </p>
      )}
    </div>
  );
}
