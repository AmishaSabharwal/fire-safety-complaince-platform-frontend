import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Loader2,
  Save,
  Send,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import {
  SurveyFormSection,
  FormField,
} from "@/components/surveys/SurveyFormSection";
import { DefectSelector } from "@/components/surveys/DefectSelector";
import { PhotoCapture } from "@/components/surveys/PhotoCapture";
import {
  getSurvey,
  submitSurvey,
  autoFillSurvey,
  Survey,
} from "@/services/surveys";
import { listSurveyFormFields } from "@/services/settings";
import { api } from "@/lib/api";
import { getAssetTypeLabel, ASSET_TYPE_CONFIG } from "@/lib/assetTypes";
import { format } from "date-fns";

// Default required fields for door surveys
const REQUIRED_DOOR_FIELDS = [
  "door_leaf_condition",
  "frame_assembly_condition",
  "hinges_condition",
  "smoke_seals_condition",
];

const SurveyExecution = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isAdmin, isComplianceOfficer } = useAuth();
  const [activeTab, setActiveTab] = useState("inspection");
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [hasChanges, setHasChanges] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
  const [autoFillBanner, setAutoFillBanner] = useState<string | null>(null);
  const [autoFillApplied, setAutoFillApplied] = useState(false);
  const { canCreate } = useAuth();
  const canCreateAssets = canCreate("asset_registry");

  const { data: survey, isLoading } = useQuery({
    queryKey: ["survey", id],
    queryFn: async () => {
      const data = await getSurvey(id!);
      if (data) {
        const inspectionData = data.inspection_data || {};
        const gapData = data.gap_measurements || {};
        const checklistRaw = data.checklist_data || {};
        setFormData({
          door_leaf_condition: inspectionData.door_leaf_condition || "",
          frame_assembly_condition:
            inspectionData.frame_assembly_condition || "",
          hinges_count: inspectionData.hinges_count || "",
          hinges_type: inspectionData.hinges_type || "",
          hinges_condition: inspectionData.hinges_condition || "",
          gap_head_mm: gapData.gap_head_mm || "",
          gap_left_mm: gapData.gap_left_mm || "",
          gap_right_mm: gapData.gap_right_mm || "",
          gap_bottom_mm: gapData.gap_bottom_mm || "",
          smoke_seals_condition: inspectionData.smoke_seals_condition || "",
          door_closer_type: inspectionData.door_closer_type || "",
          door_closer_operation: inspectionData.door_closer_operation || "",
          glass_panel_condition: inspectionData.glass_panel_condition || "",
          ironmongery_condition: inspectionData.ironmongery_condition || "",
          locks_handles_condition: inspectionData.locks_handles_condition || "",
          overall_notes: data.notes || "",
          ...(checklistRaw && typeof checklistRaw === "object"
            ? (checklistRaw as Record<string, any>)
            : {}),
        });
      }
      return data;
    },
    enabled: !!id,
  });

  // Query custom form fields for this asset type
  const { data: customFields } = useQuery({
    queryKey: ["survey-form-fields", survey?.asset_type],
    queryFn: async () => {
      return listSurveyFormFields({ asset_type: survey!.asset_type });
    },
    enabled: !!survey?.asset_type,
  });

  // Auto-fill from previous survey via Django API
  useEffect(() => {
    if (!survey || autoFillApplied) return;
    // Check if all standard fields are empty (new survey)
    const standardFields = [
      "door_leaf_condition",
      "frame_assembly_condition",
      "hinges_condition",
      "smoke_seals_condition",
      "gap_head_mm",
      "gap_left_mm",
    ];
    const allEmpty = standardFields.every((f) => !formData[f]);
    if (!allEmpty || survey.status !== "draft") return;

    const fetchPrevious = async () => {
      try {
        const autoFillData = await autoFillSurvey(survey.id);
        if (autoFillData) {
          const prefill: Record<string, any> = {};
          const inspectionData = autoFillData.inspection_data || autoFillData;
          const gapData = autoFillData.gap_measurements || autoFillData;
          const fieldsToCopy = [
            "door_leaf_condition",
            "frame_assembly_condition",
            "hinges_count",
            "hinges_type",
            "hinges_condition",
            "gap_head_mm",
            "gap_left_mm",
            "gap_right_mm",
            "gap_bottom_mm",
            "smoke_seals_condition",
            "door_closer_type",
            "door_closer_operation",
            "glass_panel_condition",
            "ironmongery_condition",
            "locks_handles_condition",
          ];
          let hasData = false;
          fieldsToCopy.forEach((f) => {
            const val = inspectionData[f] || gapData[f];
            if (val) {
              prefill[f] = val;
              hasData = true;
            }
          });
          // Also copy checklist_data
          const checklistRaw = autoFillData.checklist_data;
          if (checklistRaw && typeof checklistRaw === "object") {
            Object.entries(checklistRaw as Record<string, any>).forEach(
              ([k, v]) => {
                if (v) {
                  prefill[k] = v;
                  hasData = true;
                }
              },
            );
          }
          if (hasData) {
            setFormData((old) => ({ ...old, ...prefill }));
            const surveyDate =
              autoFillData.survey_date || autoFillData.created_at;
            if (surveyDate) {
              setAutoFillBanner(format(new Date(surveyDate), "dd MMM yyyy"));
            }
          }
        }
      } catch {
        // Auto-fill is best-effort; ignore errors
      }
      setAutoFillApplied(true);
    };
    fetchPrevious();
  }, [survey, autoFillApplied, formData]);

  const { data: surveyDefects } = useQuery({
    queryKey: ["survey-defects", id],
    queryFn: async () => {
      const res = await api.get<{ data: any[] }>(`/api/surveys/${id}/defects/`);
      return res.data;
    },
    enabled: !!id,
  });

  const { data: surveyPhotos } = useQuery({
    queryKey: ["survey-photos", id],
    queryFn: async () => {
      const { listSurveyPhotos } = await import("@/services/surveys");
      return listSurveyPhotos(id!);
    },
    enabled: !!id,
  });

  const saveMutation = useMutation({
    mutationFn: async (newStatus?: string) => {
      // Separate custom field data into checklist_data
      const knownInspectionFields = [
        "door_leaf_condition",
        "frame_assembly_condition",
        "hinges_count",
        "hinges_type",
        "hinges_condition",
        "smoke_seals_condition",
        "door_closer_type",
        "door_closer_operation",
        "glass_panel_condition",
        "ironmongery_condition",
        "locks_handles_condition",
      ];
      const gapFields = [
        "gap_head_mm",
        "gap_left_mm",
        "gap_right_mm",
        "gap_bottom_mm",
      ];
      const inspectionData: Record<string, any> = {};
      const gapMeasurements: Record<string, any> = {};
      const checklistData: Record<string, any> = {};
      Object.entries(formData).forEach(([key, value]) => {
        if (knownInspectionFields.includes(key)) {
          inspectionData[key] = value || null;
        } else if (gapFields.includes(key)) {
          gapMeasurements[key] = value || null;
        } else if (key !== "overall_notes") {
          checklistData[key] = value;
        }
      });
      const updateData: any = {
        inspection_data: inspectionData,
        gap_measurements: gapMeasurements,
        checklist_data: checklistData,
        notes: formData.overall_notes || null,
      };
      if (newStatus) {
        updateData.status = newStatus;
      }
      await submitSurvey(id!, updateData);
    },
    onSuccess: async () => {
      // Invalidate all survey-related queries to reflect changes everywhere
      await queryClient.invalidateQueries({ queryKey: ["survey", id] });
      await queryClient.invalidateQueries({ queryKey: ["surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["building-surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["asset-detail"] });
      await queryClient.invalidateQueries({ queryKey: ["assets"] });
      setHasChanges(false);
      toast({ title: "Survey saved successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to save survey",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Validate required fields before submission
  const validateForSubmission = (): boolean => {
    const errors: Record<string, boolean> = {};
    const hasDoor =
      ASSET_TYPE_CONFIG[survey?.asset_type || ""]?.hasDoorSurveyFields ?? false;

    // Check standard required fields
    if (hasDoor) {
      REQUIRED_DOOR_FIELDS.forEach((f) => {
        if (!formData[f]) errors[f] = true;
      });
    }

    // Check custom required fields
    if (customFields) {
      customFields
        .filter((f: any) => f.required || f.is_required)
        .forEach((f: any) => {
          const key = f.field_key || f.field_name;
          if (!formData[key]) errors[key] = true;
        });
    }

    setFieldErrors(errors);
    const missingCount = Object.keys(errors).length;
    if (missingCount > 0) {
      toast({
        title: "Required fields missing",
        description: `Please complete ${missingCount} required field${missingCount > 1 ? "s" : ""} before submitting.`,
        variant: "destructive",
      });
      setActiveTab("inspection");
      return false;
    }
    return true;
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      const knownInspectionFields = [
        "door_leaf_condition",
        "frame_assembly_condition",
        "hinges_count",
        "hinges_type",
        "hinges_condition",
        "smoke_seals_condition",
        "door_closer_type",
        "door_closer_operation",
        "glass_panel_condition",
        "ironmongery_condition",
        "locks_handles_condition",
      ];
      const gapFields = [
        "gap_head_mm",
        "gap_left_mm",
        "gap_right_mm",
        "gap_bottom_mm",
      ];
      const inspectionData: Record<string, any> = {};
      const gapMeasurements: Record<string, any> = {};
      const checklistData: Record<string, any> = {};
      Object.entries(formData).forEach(([key, value]) => {
        if (knownInspectionFields.includes(key)) {
          inspectionData[key] = value || null;
        } else if (gapFields.includes(key)) {
          gapMeasurements[key] = value || null;
        } else if (key !== "overall_notes") {
          checklistData[key] = value;
        }
      });
      await submitSurvey(id!, {
        inspection_data: inspectionData,
        gap_measurements: gapMeasurements,
        checklist_data: checklistData,
        notes: formData.overall_notes || null,
        status: "submitted",
      });
    },
    onSuccess: async () => {
      // Invalidate all survey-related queries when submitted
      await queryClient.invalidateQueries({ queryKey: ["survey", id] });
      await queryClient.invalidateQueries({ queryKey: ["surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["building-surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["asset-detail"] });
      await queryClient.invalidateQueries({ queryKey: ["assets"] });
      await queryClient.invalidateQueries({ queryKey: ["quotations"] });
      toast({ title: "Survey submitted for review" });
      navigate(`/assets/${survey?.asset}`);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to submit survey",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
    // Clear error for this field
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const n = { ...prev };
        delete n[field];
        return n;
      });
    }
  };

  const handleSubmit = () => {
    if (validateForSubmission()) {
      submitMutation.mutate();
    }
  };

  const canEdit =
    survey?.status === "draft" || survey?.status === "in_progress";
  const canSubmit = canEdit && survey?.surveyor === user?.id;
  const canReview =
    (isAdmin || isComplianceOfficer) && survey?.status === "submitted";

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!survey) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Survey not found</p>
          <Button variant="link" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </AppLayout>
    );
  }

  const asset = survey;
  const hasDoorFields =
    ASSET_TYPE_CONFIG[asset?.asset_type || ""]?.hasDoorSurveyFields ?? false;

  // Group custom fields by section
  const customSections: Record<string, FormField[]> = {};
  if (customFields && customFields.length > 0) {
    customFields.forEach((cf: any) => {
      const section = cf.section_name || cf.asset_type || "Custom";
      if (!customSections[section]) customSections[section] = [];
      const rawOptions = cf.options ?? cf.field_options;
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
      customSections[section].push({
        name: cf.field_key || cf.field_name,
        label: cf.field_label || cf.label,
        type: (cf.field_type || "text") as any,
        required: cf.required || cf.is_required,
        options,
      });
    });
  }

  const hasCustomFields = Object.keys(customSections).length > 0;

  return (
    <AppLayout>
      <div className="space-y-4 pb-24">
        {/* Auto-fill banner */}
        {autoFillBanner && (
          <div className="flex items-center gap-2 p-3 rounded-lg border border-primary/30 bg-primary/5 text-sm">
            <Info className="h-4 w-4 text-primary shrink-0" />
            <span className="flex-1">
              Pre-filled from survey on {autoFillBanner}. Review and update as
              needed.
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setAutoFillBanner(null)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        <div className="flex items-center gap-4 sticky top-0 bg-background z-10 py-2 -mx-4 px-4 border-b">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/assets/${survey.asset}`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold truncate">
                {asset?.asset_name || asset?.asset_type}
              </h1>
              <Badge variant="secondary" className="shrink-0">
                {survey.status.split("_").join(" ")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground truncate">
              {getAssetTypeLabel(asset?.asset_type || "")}
            </p>
          </div>
          <div className="flex gap-2">
            {canEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveMutation.mutate(undefined)}
                disabled={!hasChanges || saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span className="hidden sm:inline ml-2">Save</span>
              </Button>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="inspection" className="text-xs sm:text-sm">
              Inspection
            </TabsTrigger>
            <TabsTrigger value="defects" className="text-xs sm:text-sm">
              Defects ({surveyDefects?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="photos" className="text-xs sm:text-sm">
              Photos ({surveyPhotos?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inspection" className="mt-4 space-y-4">
            {/* Standard fields (if no custom fields configured) */}
            {!hasCustomFields && hasDoorFields && (
              <>
                <SurveyFormSection
                  title="Door Leaf"
                  fields={[
                    {
                      name: "door_leaf_condition",
                      label: "Condition",
                      type: "condition",
                      required: true,
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Frame Assembly"
                  fields={[
                    {
                      name: "frame_assembly_condition",
                      label: "Condition",
                      type: "condition",
                      required: true,
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Hinges"
                  fields={[
                    { name: "hinges_count", label: "Count", type: "number" },
                    { name: "hinges_type", label: "Type", type: "text" },
                    {
                      name: "hinges_condition",
                      label: "Condition",
                      type: "condition",
                      required: true,
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Gap Measurements (mm)"
                  fields={[
                    { name: "gap_head_mm", label: "Head", type: "number" },
                    { name: "gap_left_mm", label: "Left", type: "number" },
                    { name: "gap_right_mm", label: "Right", type: "number" },
                    { name: "gap_bottom_mm", label: "Bottom", type: "number" },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Smoke Seals"
                  fields={[
                    {
                      name: "smoke_seals_condition",
                      label: "Condition",
                      type: "condition",
                      required: true,
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Door Closer"
                  fields={[
                    { name: "door_closer_type", label: "Type", type: "text" },
                    {
                      name: "door_closer_operation",
                      label: "Operation",
                      type: "condition",
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Glass Panels"
                  fields={[
                    {
                      name: "glass_panel_condition",
                      label: "Condition",
                      type: "condition",
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
                <SurveyFormSection
                  title="Ironmongery & Hardware"
                  fields={[
                    {
                      name: "ironmongery_condition",
                      label: "Ironmongery",
                      type: "condition",
                    },
                    {
                      name: "locks_handles_condition",
                      label: "Locks & Handles",
                      type: "condition",
                    },
                  ]}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
              </>
            )}
            {!hasCustomFields && !hasDoorFields && (
              <SurveyFormSection
                title="General Condition"
                fields={[
                  {
                    name: "frame_assembly_condition",
                    label: "Overall Condition",
                    type: "condition",
                  },
                  {
                    name: "glass_panel_condition",
                    label: "Component Condition",
                    type: "condition",
                  },
                ]}
                formData={formData}
                onChange={handleFieldChange}
                disabled={!canCreateAssets}
                errors={fieldErrors}
              />
            )}

            {/* Custom fields from form builder */}
            {hasCustomFields &&
              Object.entries(customSections).map(([sectionName, fields]) => (
                <SurveyFormSection
                  key={sectionName}
                  title={sectionName}
                  fields={fields}
                  formData={formData}
                  onChange={handleFieldChange}
                  disabled={!canCreateAssets}
                  errors={fieldErrors}
                />
              ))}

            <SurveyFormSection
              title="Overall Assessment"
              fields={[
                { name: "overall_notes", label: "Notes", type: "textarea" },
              ]}
              formData={formData}
              onChange={handleFieldChange}
              disabled={!canCreateAssets}
              errors={fieldErrors}
            />
          </TabsContent>

          <TabsContent value="defects" className="mt-4">
            <DefectSelector
              surveyId={id!}
              existingDefects={surveyDefects || []}
              disabled={!canCreateAssets}
            />
          </TabsContent>

          <TabsContent value="photos" className="mt-4">
            <PhotoCapture
              surveyId={id!}
              photos={surveyPhotos || []}
              disabled={!canCreateAssets}
            />
          </TabsContent>
        </Tabs>

        {canSubmit && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t shadow-lg">
            <div className="max-w-3xl mx-auto flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => saveMutation.mutate("in_progress")}
                disabled={saveMutation.isPending}
              >
                <Save className="mr-2 h-4 w-4" />
                Save Progress
              </Button>
              <Button
                className="flex-1"
                onClick={handleSubmit}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Submit Survey
              </Button>
            </div>
          </div>
        )}

        {canReview && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t shadow-lg">
            <div className="max-w-3xl mx-auto">
              <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-5 w-5" />
                    <span className="font-medium">
                      This survey is awaiting your review
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default SurveyExecution;
