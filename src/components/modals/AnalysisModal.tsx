import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Package, XCircle, Loader2 } from "lucide-react";
import { ConfirmActionModal } from "./ConfirmActionModal";
import { toast } from "../ui/sonner";
import { getDefectAnalysis } from "@/services/surveys";
import { ImageUpload } from "../surveys/form/ImageUpload";
import { CustomerFormStepper } from "../customers/form/CustomerFormStepper";
import { AnalysisResponse } from "../surveys/form/ImageAnalyze";
import { AnalysisPreview } from "../surveys/form/AnalysisPreview";

export function AnalysisModal({
  isOpen,
  onClose,
  onSave,
  checklistItem,
  assetInfo,
  surveyId,
  initialState,
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);

  const [state, setState] = useState({
    image: null,
    aiResults: null,
    selectedRectifications: [],
    selectedSOR: [],
  });

  const [showConfirm, setShowConfirm] = useState(false);
  const steps = [
    { label: "Upload", description: "" },
    { label: "Analyze", description: "" },
    { label: "Preview", description: "" },
  ];

  useEffect(() => {
    if (!isOpen) return;

    const hasExisting = !!initialState?.aiResults;
    setState({
      image: hasExisting ? initialState.image : null,
      aiResults: hasExisting ? initialState.aiResults : null,
      selectedRectifications: hasExisting
        ? initialState.selectedRectifications || []
        : [],
      selectedSOR: hasExisting
        ? initialState.selectedSOR || []
        : [],
    });
    setStep(hasExisting ? 2 : 1);
  }, [isOpen, checklistItem?.id]);

  const updateState = (updates) => {
    setState((prev) => ({ ...prev, ...updates }));
  };

  // ─── ANALYZE ───
  const handleAnalyze = async () => {
    if (!state.image) {
      toast.error("Upload image first");
      return;
    }

    setLoading(true);
    try {
      const res = await getDefectAnalysis(
        surveyId,
        state.image,
        checklistItem?.label
      );

      const analysis = res?.data?.analysis_result || res?.analysis_result;
      updateState({
        aiResults: res?.data || res,
        selectedRectifications: [],
        selectedSOR: [],
      });

      setStep(2);
    } catch (e) {
      toast.error("Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!state.selectedRectifications.length && !state.selectedSOR.length) {
      toast.error("Select at least one item");
      return;
    }
    setShowConfirm(true);
  };

  const confirmSave = () => {
    onSave(checklistItem.id, state);
    setStep(3);
    setShowConfirm(false);
    handleClose();
  };

  if (!checklistItem || !assetInfo) return null;

  const handleClose = () => {
    setState({
      image: null,
      aiResults: null,
      selectedRectifications: [],
      selectedSOR: [],
    });

    setStep(1);
    setLoading(false);
    setShowConfirm(false);
    onClose();
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(o) => !o && handleClose()}>
        <DialogContent onPointerDownOutside={(e) => e.preventDefault()} className="w-[95vw] max-w-5xl h-[90vh] max-h-[90vh] flex flex-col overflow-hidden [&>button]:hidden rounded-md ">

          {/* HEADER */}
          <DialogHeader className="p-2 sm:p-6 space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between gap-2">
              <DialogTitle className="text-sm sm:text-base leading-tight">
                {checklistItem.label}
              </DialogTitle>

              <Badge
                variant="destructive"
                className="text-[10px] sm:text-xs px-2 py-0.5"
              >
                <XCircle className="h-3 w-3 mr-1" /> Fail
              </Badge>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground">
              <Package className="h-3 w-3" />
              <span className="truncate">
                {assetInfo.code} | {assetInfo.type}
              </span>
            </div>
          </DialogHeader>

          <Separator />

          {/* STEP INDICATOR */}
          <div className="px-2 py-2">
            <CustomerFormStepper
              steps={steps}
              currentStep={step - 1}
              onStepClick={(s) => {
                if (s === 0) setStep(1);
                if (s === 1 && state.aiResults) setStep(2);
                if (s === 2 && state.aiResults) setStep(3);
              }}
            />
          </div>

          {/* BODY */}
          <div className="flex-1 p-2 sm:p-6 space-y-4 overflow-y-auto">
            {/* STEP 1 */}
            {step === 1 && (
              <div className="flex flex-col flex-1">
                <ImageUpload
                  file={state.image}
                  onChange={(file) =>
                    updateState({ image: file, aiResults: null })
                  }
                />
              </div>
            )}
            {/* STEP 2 */}
            {step === 2 && state.aiResults && (
              <AnalysisResponse
                aiResults={state.aiResults}
                selectedRectifications={state.selectedRectifications}
                selectedSOR={state.selectedSOR}
                onChange={({ rectifications, sor }) => {
                  if (rectifications) updateState({ selectedRectifications: rectifications });
                  if (sor) updateState({ selectedSOR: sor });
                }}
                onResultsChange={({ rectifications, sorList }) => {
                  // Merge back into aiResults so AnalysisPreview sees the full list
                  updateState({
                    aiResults: {
                      ...state.aiResults,
                      analysis_result: {
                        ...(state.aiResults?.analysis_result ?? state.aiResults),
                        Rectification: rectifications,
                        SOR: sorList,
                      },
                    },
                  });
                }}
              />
            )}
            {/* STEP 3 */}
            {step === 3 && (
              <AnalysisPreview
                aiResults={state.aiResults}
                selectedRectifications={state.selectedRectifications}
                selectedSOR={state.selectedSOR}
                showOnlySelected
              />
            )}

            {loading && (
              <div className="absolute inset-0 z-50 gap-2 flex items-center justify-center bg-background/50 backdrop-blur-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing your defect image...</span>
              </div>
            )}
          </div>

          <Separator />

          {/* FOOTER */}
          <DialogFooter className="p-2 gap-2 flex justify-between">
            {step === 1 && (
              <>
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button onClick={handleAnalyze}>
                  Analyze
                </Button></>
            )}
            {step === 2 && (
              <>
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={() => {
                  if (!state.selectedRectifications.length && !state.selectedSOR.length) {
                    toast.error("Select at least one item");
                    return;
                  }
                  setStep(3);
                }}>
                  Preview
                </Button>
              </>
            )}
            {step === 3 && (
              <>
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back to Edit
                </Button>

                <Button onClick={handleSave}>
                  Confirm & Save
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmActionModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={confirmSave}
        title="Confirm Defect Analysis"
        description={
          <>
            Are you sure you want to save these rectifications and SOR items?
            <br />
            <br />
            <span className="font-semibold text-foreground">Important:</span> Once
            saved, this analysis will be locked and you will not be able to edit
            it further for this item.
          </>
        }
      />
    </>
  );
}