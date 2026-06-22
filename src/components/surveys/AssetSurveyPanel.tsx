import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAsset, getAssetSurveyHistory } from "@/services/assets";
import {
  getSurvey,
  submitSurvey,
  updateSurveyDraft,
  saveAiSurveyResults,
  fetchAiSurveyResults,
} from "@/services/surveys";
import { listChecklists, listCustomChecklistItems } from "@/services/settings";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ChecklistSection } from "./ChecklistSection";
import { Save, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  getChecklistsForAssetType,
  type ChecklistItem,
} from "@/lib/inspectionChecklists";
import { AssetSurveyHeader } from "./AssetSurveyHeader";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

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
  const { canCreate } = useAuth();
  const canCreateSurvey = canCreate("surveys");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [checklistData, setChecklistData] = useState<
    Record<string, Record<string, string>>
  >({});
  const [surveyId, setSurveyId] = useState<string | null>(
    existingSurveyId || null,
  );
  const [activeTab, setActiveTab] = useState("inspection");
  const [editableRectification, setEditableRectification] = useState<
    Record<string, string>
  >({});
  const [editableSOR, setEditableSOR] = useState<Record<string, string>>({});
  const [aiResultsData, setAiResultsData] = useState<Record<string, any>>({});
  const [aiResultsByItem, setAiResultsByItem] = useState<Record<string, any>>(
    {},
  );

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
          (s: any) => String(s?.building_survey) === String(buildingSurveyId),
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

  // Merge standard + custom checklists
  const activeChecklists = useMemo(() => {
    if (!asset) return [];
    const standardDefs = getChecklistsForAssetType(asset?.asset_type);

    return standardDefs
      .filter((def) => {
        // Respect per-checklist enable/disable from settings
        const record = enabledChecklists?.find(
          (c: any) => c.checklist_code === def.code,
        );
        return record ? record.enabled : true;
      })
      .map((def) => {
        const extras: ChecklistItem[] = (customItems || [])
          .filter(
            (ci: any) =>
              ci?.checklist_code === def?.code ||
              ci?.checklist_code === "custom" ||
              !ci?.checklist_code,
          )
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

  const handleAiResult = (itemId: string, result: any, label?: string) => {
    setAiResultsData((prev) => ({
      ...prev,
      [itemId]: {
        ...(result || {}),
        label: label || (result as any)?.label || itemId,
      },
    }));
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

      const manualSor = selectedSorIds
        .filter((s: string) => s.startsWith("manual:"))
        .map((value: string) => {
          try {
            return JSON.parse(
              decodeURIComponent(value.slice("manual:".length)),
            );
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      const selectedSorObjectIds = selectedSorIds.filter(
        (s: string) => !s.startsWith("manual:"),
      );
      const sor = Array.isArray(result?.SOR)
        ? result.SOR.filter((s: any) =>
            selectedSorObjectIds.includes(s?.id ?? ""),
          )
        : [];

      const combinedSor = [...sor, ...manualSor];

      // Skip items with nothing selected
      if (rectification?.length === 0 && combinedSor?.length === 0) return;

      // Persist the stable S3 key when available; presigned URLs expire.
      const imageUrl = data?.image_key || data?.image_url;

      items?.push({
        id: data?.id,
        checklist_item: data?.label || itemId,
        rectification,
        sor: combinedSor,
        image_url: imageUrl,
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
        overall_notes:
          existingSurvey?.overall_notes || existingSurvey?.notes || "",
      });
      // Load existing checklist data
      if (
        existingSurvey?.checklist_data &&
        typeof existingSurvey?.checklist_data === "object"
      ) {
        setChecklistData(
          existingSurvey?.checklist_data as Record<
            string,
            Record<string, string>
          >,
        );
      }
    }
  }, [existingSurvey]);

  const isFireDoor = asset?.asset_type === "fire_door";
  const isSurveyLocked =
    !!existingSurvey &&
    ["submitted", "under_review", "approved"].includes(existingSurvey.status);

  const saveMutation = useMutation({
    mutationFn: async (complete: boolean) => {
      const finalChecklistData = { ...checklistData };

      if (complete) {
        activeChecklists?.forEach((checklist: any) => {
          const code = String(checklist?.code || "");
          if (!code) return;

          const section = finalChecklistData[code]
            ? { ...finalChecklistData[code] }
            : {};
          const items = [
            ...(checklist?.items || []),
            ...(checklist?.customItems || []),
          ];

          items.forEach((it: any) => {
            const id = String(it?.id || "");
            if (id && (!section[id] || section[id].trim() === "")) {
              section[id] = "pass";
            }
          });

          finalChecklistData[code] = section;
        });
      }

      const payload: Record<string, any> = {
        checklist_data: finalChecklistData,
        overall_notes: formData?.overall_notes || null,
      };

      if (isFireDoor) {
        payload.door_leaf_condition = formData?.door_leaf_condition || null;
        payload.frame_assembly_condition =
          formData?.frame_assembly_condition || null;
        payload.glass_panel_condition = formData?.glass_panel_condition || null;
        payload.smoke_seals_condition = formData?.smoke_seals_condition || null;
        payload.hinges_type = formData?.hinges_type || null;
        payload.hinges_count = formData?.hinges_count
          ? parseInt(formData?.hinges_count, 10)
          : null;
        payload.hinges_condition = formData?.hinges_condition || null;
        payload.door_closer_type = formData?.door_closer_type || null;
        payload.door_closer_operation = formData?.door_closer_operation || null;
        payload.locks_handles_condition =
          formData?.locks_handles_condition || null;
        payload.ironmongery_condition = formData?.ironmongery_condition || null;
        payload.gap_head_mm = formData?.gap_head_mm
          ? parseFloat(formData?.gap_head_mm)
          : null;
        payload.gap_left_mm = formData?.gap_left_mm
          ? parseFloat(formData?.gap_left_mm)
          : null;
        payload.gap_right_mm = formData?.gap_right_mm
          ? parseFloat(formData?.gap_right_mm)
          : null;
        payload.gap_bottom_mm = formData?.gap_bottom_mm
          ? parseFloat(formData?.gap_bottom_mm)
          : null;
      }

      if (surveyId) {
        if (complete) {
          await submitSurvey(surveyId, payload);
        } else {
          await updateSurveyDraft(surveyId, payload);
        }
        navigate(-1);

        // Always save AI results if we have any, ensuring individual defect saves persist
        const aiPayload = buildAiPayload();
        if (aiPayload.items.length > 0) {
          await saveAiSurveyResults(surveyId, aiPayload);
        }

        return surveyId;
      }

      throw new Error(
        "Survey record was not found for this asset. Please refresh the page and reopen the asset survey.",
      );
    },

    onSuccess: (newSurveyId, complete) => {
      setSurveyId(newSurveyId);
      queryClient.invalidateQueries({
        queryKey: ["asset-survey", assetId, buildingSurveyId],
      });
      queryClient.invalidateQueries({
        queryKey: ["building-survey", buildingSurveyId],
      });
      queryClient.invalidateQueries({
        queryKey: ["ai-survey-results", newSurveyId],
      });

      if (complete) {
        toast.success("Asset survey completed");
        onComplete();
      } else {
        toast.success("Survey saved");
        if (onDraftSaved) onDraftSaved();
      }
    },
    onError: (error: any) => {
      toast.error(
        "Failed to save: " + error?.data?.checklist_data || error?.message,
      );
    },
  });

  const handleChecklistChange = (
    checklistCode: string,
    itemId: string,
    value: string,
  ) => {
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
      const resolvedKey = checklistKeyLookup.validIds.has(rawKey)
        ? rawKey
        : checklistKeyLookup.byLabel.get(rawKey) || rawKey;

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
      const section = code && checklistData?.[code] ? checklistData[code] : {};
      const items = [...(c?.items || []), ...(c?.customItems || [])] as any[];
      const answeredInSection = items.filter((it) => {
        const id = String(it?.id ?? "");
        const v = id ? section?.[id] : "";
        return typeof v === "string" && v.trim() !== "";
      }).length;
      return sum + answeredInSection;
    }, 0);

    const failCount = checklists.reduce((sum, c: any) => {
      const code = String(c?.code ?? "");
      const section = code && checklistData?.[code] ? checklistData[code] : {};
      const items = [...(c?.items || []), ...(c?.customItems || [])] as any[];
      const failInSection = items.filter((it) => {
        const id = String(it?.id ?? "");
        const v = id ? section?.[id] : "";
        return v === "fail";
      }).length;
      return sum + failInSection;
    }, 0);

    const allAnswered = !hasChecklists || answeredCount >= totalItems;

    return { totalItems, hasChecklists, answeredCount, failCount, allAnswered };
  }, [activeChecklists, checklistData]);

  const disableComplete = isSurveyLocked || saveMutation?.isPending;

  if (loadingSurvey) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const assetInfoContext = asset
    ? {
        code: asset.asset_reference || "N/A",
        type: asset.asset_type || "Unknown",
        label: asset.name || "",
        status: asset.compliance_status || "Unknown",
      }
    : undefined;

  return (
    <div className="space-y-4">
      {asset && (
        <AssetSurveyHeader
          asset={asset}
          surveyStartedAt={existingSurvey?.created_at || null}
          stats={{
            checked: checklistSelection.answeredCount,
            total: checklistSelection.totalItems,
            fails: checklistSelection.failCount,
          }}
        />
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsContent value="inspection" className="space-y-4 mt-4">
          {/* Standard & custom checklists */}
          {activeChecklists?.map((checklist) => (
            <div key={checklist?.code} className="space-y-4">
              <ChecklistSection
                onSaveDraft={() => saveMutation.mutate(false)}
                title={checklist?.name}
                description={checklist?.description}
                items={checklist?.items}
                values={
                  (checklistData[checklist?.code] || {}) as Record<
                    string,
                    "pass" | "fail" | "na" | ""
                  >
                }
                onChange={(itemId, value) =>
                  handleChecklistChange(checklist?.code, itemId, value)
                }
                disabled={isSurveyLocked || canCreateSurvey === false}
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
                  values={
                    (checklistData[checklist?.code] || {}) as Record<
                      string,
                      "pass" | "fail" | "na" | ""
                    >
                  }
                  onChange={(itemId, value) =>
                    handleChecklistChange(checklist?.code, itemId, value)
                  }
                  disabled={isSurveyLocked || canCreateSurvey === false}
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
        </TabsContent>
      </Tabs>
      {canCreateSurvey && (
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
      )}
    </div>
  );
}
