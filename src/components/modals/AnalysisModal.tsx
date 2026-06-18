import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, XCircle, Loader2, Check } from "lucide-react";
import { ConfirmActionModal } from "./ConfirmActionModal";
import { toast } from "../ui/sonner";
import { getDefectAnalysis, getSorAnalysis } from "@/services/surveys";
import { ImageUpload } from "../surveys/form/ImageUpload";
import { AnalysisResponse } from "../surveys/form/ImageAnalyze";
import { AnalysisPreview } from "../surveys/form/AnalysisPreview";
import { SORResponse } from "../surveys/form/RectificationAnalyze";

type ChecklistItemLike = {
  id?: string;
  label?: string;
};

type AssetInfoLike = {
  code?: string;
  type?: string;
};

type AnalysisModalState = {
  image: File | null;
  aiResults: any | null;
  selectedRectifications: string[];
  selectedSOR: string[];
};

type AnalysisModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    checklistItemId: string | undefined,
    state: AnalysisModalState,
  ) => void;
  checklistItem?: ChecklistItemLike | null;
  assetInfo?: AssetInfoLike | null;
  surveyId: string;
  initialState?: Partial<AnalysisModalState> | null;
};

export function AnalysisModal(props: AnalysisModalProps) {
  const {
    isOpen,
    onClose,
    onSave,
    checklistItem,
    assetInfo,
    surveyId,
    initialState,
  } = props;
  const [imageAnalyzing, setImageAnalyzing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const [state, setState] = useState<AnalysisModalState>({
    image: null,
    aiResults: null,
    selectedRectifications: [],
    selectedSOR: [],
  });

  const [showConfirm, setShowConfirm] = useState(false);
  const initialImage = initialState?.image;
  const initialAiResults = initialState?.aiResults;
  const initialSelectedRectifications = initialState?.selectedRectifications;
  const initialSelectedSOR = initialState?.selectedSOR;

  const STEPS = [
    {
      label: "Upload",
      description: "Upload a defect image for AI analysis",
    },
    {
      label: "Rectification Analysis",
      description: "Review and select recommended rectifications",
    },
    {
      label: "SOR Analysis",
      description: "Match selected rectifications with relevant SOR items",
    },
    {
      label: "Preview Analysis",
      description: "Review and confirm your final selections",
    },
  ];

  const setStep = (nextStep: number) => {
    if (nextStep < currentStep) {
      transitionTo(nextStep, "left");
    } else {
      setCompletedSteps((prev) => new Set([...prev, currentStep]));
      transitionTo(nextStep, "right");
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const hasExisting = !!initialAiResults;
    setState({
      image: hasExisting ? initialImage : null,
      aiResults: hasExisting ? initialAiResults : null,
      selectedRectifications: hasExisting
        ? initialSelectedRectifications || []
        : [],
      selectedSOR: hasExisting ? initialSelectedSOR || [] : [],
    });
    setCurrentStep(hasExisting ? 1 : 0);
    setCompletedSteps(hasExisting ? new Set([0]) : new Set());
  }, [
    isOpen,
    checklistItem?.id,
    initialImage,
    initialAiResults,
    initialSelectedRectifications,
    initialSelectedSOR,
  ]);

  const updateState = (updates: Partial<AnalysisModalState>) => {
    setState((prev) => ({ ...prev, ...updates }));
  };

  // ─── ANALYZE ───
  const handleAnalyze = async () => {
    if (!state?.image) {
      toast.error("Upload image first");
      return;
    }

    setImageAnalyzing(true);
    try {
      const res = await getDefectAnalysis(
        surveyId,
        state?.image,
        checklistItem?.label,
      );

      updateState({
        // Keep both the preview URL (`image_url`) and stable key (`image_key`) if provided.
        aiResults: res?.data || res,
        selectedRectifications: [],
      });

      setStep(1);
    } catch (e) {
      toast.error("Analysis failed");
    } finally {
      setImageAnalyzing(false);
    }
  };

  const handleSorAnalyze = async () => {
    if (!state?.image) {
      toast.error("Upload image first");
      return;
    }

    setAnalyzing(true);
    try {
      const res = await getSorAnalysis(
        surveyId,
        checklistItem?.label,
        state?.selectedRectifications,
        state?.aiResults?.image_url,
      );

      const next = res?.data || res;
      const preservedImageUrl =
        next?.image_url || state?.aiResults?.image_url || null;
      const preservedImageKey =
        next?.image_key || state?.aiResults?.image_key || null;
      updateState({
        aiResults: {
          ...(next || {}),
          image_url: preservedImageUrl,
          image_key: preservedImageKey,
        },
        selectedSOR: [],
      });

      setStep(2);
    } catch (e) {
      toast.error("Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = () => {
    setShowConfirm(true);
  };

  const confirmSave = () => {
    onSave(checklistItem?.id, state);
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

    setCurrentStep(0);
    setCompletedSteps(new Set());
    setAnalyzing(false);
    setShowConfirm(false);
    onClose();
  };

  const progressPercent = Math.round((currentStep / (STEPS?.length - 1)) * 100);

  const transitionTo = (nextStep: number, direction: "left" | "right") => {
    setTimeout(() => {
      setCurrentStep(nextStep);
    }, 220);
  };

  const handleStepClick = async (step: number) => {
    if (step < currentStep) {
      transitionTo(step, "left");
    } else if (step > currentStep) {
      setCompletedSteps((prev) => new Set([...prev, currentStep]));
      transitionTo(step, "right");
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(o) => !o && handleClose()}>
        <DialogContent
          onPointerDownOutside={(e) => e.preventDefault()}
          className="w-[95vw] max-w-5xl h-[90vh] max-h-[90vh] flex flex-col overflow-hidden [&>button]:hidden rounded-md "
        >
          {/* HEADER */}
          <DialogHeader className="p-2 sm:p-6 space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between gap-2">
              <DialogTitle className="text-sm sm:text-base leading-tight">
                {checklistItem?.label}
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
                {assetInfo?.code} | {assetInfo?.type}
              </span>
            </div>
          </DialogHeader>
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm px-6 py-5">
            {/* Progress bar */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Step {currentStep + 1} of {STEPS?.length}
                </span>
                <span className="text-[11px] font-semibold text-zinc-500">
                  {progressPercent}% complete
                </span>
              </div>
              <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-zinc-900 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Step indicators */}
            <div className="relative flex items-start justify-between">
              {/* Connecting line behind steps */}
              <div
                className="absolute top-4 left-0 right-0 h-px bg-zinc-100 z-0"
                style={{ left: "2rem", right: "2rem" }}
              />

              {STEPS?.map((s, index) => {
                const isCompleted = completedSteps?.has(index);
                const isActive = index === currentStep;
                const isPast = index < currentStep;

                return (
                  <button
                    key={index}
                    onClick={() => handleStepClick(index)}
                    disabled={
                      index > currentStep && !completedSteps?.has(index - 1)
                    }
                    className="relative z-10 flex flex-col items-center gap-2 group flex-1 disabled:cursor-not-allowed"
                  >
                    {/* Circle */}
                    <div
                      className={`
                        flex items-center justify-center h-8 w-8 rounded-full border-2 text-sm font-semibold
                        transition-all duration-300 ease-out
                        ${
                          isCompleted || isPast
                            ? "bg-zinc-900 border-zinc-900 text-white"
                            : isActive
                              ? "bg-white border-zinc-900 text-zinc-900 shadow-[0_0_0_4px_rgba(0,0,0,0.06)]"
                              : "bg-white border-zinc-200 text-zinc-400 group-hover:border-zinc-400 group-hover:text-zinc-600"
                        }
                      `}
                    >
                      {isCompleted || isPast ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : (
                        <span className="text-xs">{index + 1}</span>
                      )}
                    </div>

                    {/* Label */}
                    <div className="text-center">
                      <div
                        className={`text-xs font-semibold transition-colors duration-200 ${
                          isActive
                            ? "text-zinc-900"
                            : isPast || isCompleted
                              ? "text-zinc-600"
                              : "text-zinc-400"
                        }`}
                      >
                        {s.label}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5 hidden sm:block leading-tight max-w-[100px]">
                        {s.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          {/* STEP INDICATOR */}

          {/* BODY */}
          <div className="flex-1 p-2 sm:p-6 space-y-4 overflow-y-auto">
            {/* STEP 1 */}
            {currentStep === 0 && (
              <div className="flex flex-col flex-1">
                <ImageUpload
                  file={state?.image}
                  onChange={(file) =>
                    updateState({ image: file, aiResults: null })
                  }
                />
              </div>
            )}
            {/* STEP 2 */}
            {currentStep === 1 && (
              <AnalysisResponse
                defectImage={state.image}
                aiResults={
                  state.aiResults || { analysis_result: { Rectification: [] } }
                }
                selectedRectifications={state?.selectedRectifications}
                onChange={({ rectifications }) => {
                  updateState({ selectedRectifications: rectifications });
                }}
                onResultsChange={({ rectifications }) => {
                  // Merge back into aiResults so AnalysisPreview sees the full list
                  updateState({
                    aiResults: {
                      ...state?.aiResults,
                      analysis_result: {
                        ...(state?.aiResults?.analysis_result ??
                          state?.aiResults),
                        Rectification: rectifications,
                      },
                    },
                  });
                }}
              />
            )}
            {currentStep === 2 && state?.aiResults && (
              <SORResponse
                defectImage={state.image}
                aiResults={
                  state.aiResults || { analysis_result: { Rectification: [] } }
                }
                selectedRectifications={state?.selectedRectifications}
                selectedSOR={state?.selectedSOR}
                onChange={({ sor }) => {
                  if (sor) updateState({ selectedSOR: sor });
                }}
                onResultsChange={({ sorList }) => {
                  // Merge back into aiResults so AnalysisPreview sees the full list
                  updateState({
                    aiResults: {
                      ...state?.aiResults,
                      analysis_result: {
                        ...(state?.aiResults?.analysis_result ??
                          state?.aiResults),
                        SOR: sorList,
                      },
                    },
                  });
                }}
              />
            )}

            {/* STEP 3 */}
            {currentStep === 3 && (
              <AnalysisPreview
                defectImage={state.image}
                aiResults={
                  state.aiResults || { analysis_result: { Rectification: [] } }
                }
                selectedRectifications={state?.selectedRectifications}
                selectedSOR={state?.selectedSOR}
                showOnlySelected
              />
            )}

            {imageAnalyzing && (
              <div className="absolute inset-0 z-50 gap-2 flex items-center justify-center bg-background/50 backdrop-blur-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing your defect image...</span>
              </div>
            )}
            {analyzing && (
              <div className="absolute inset-0 z-50 gap-2 flex items-center justify-center bg-background/50 backdrop-blur-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing rectifications...</span>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <DialogFooter className="p-2 gap-2 flex justify-between">
            {currentStep === 0 && (
              <>
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button onClick={handleAnalyze}>Analyze with AI</Button>
                <Button
                  onClick={() => {
                    if (!state?.image) {
                      toast.error("Please upload defect image");
                      return;
                    }
                    setStep(1);
                  }}
                >
                  Skip Analyzing
                </Button>
              </>
            )}
            {currentStep === 1 && (
              <>
                <Button variant="outline" onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button
                  onClick={() => {
                    if (!state?.selectedRectifications?.length) {
                      toast.error("Add at least one rectification item");
                      return;
                    }
                    handleSorAnalyze();
                  }}
                >
                  Get SOR with AI
                </Button>
                <Button onClick={handleAnalyze}>
                  Get Reactifications with AI
                </Button>
                <Button
                  onClick={() => {
                    const rectifications = state?.selectedRectifications?.length
                      ? state.selectedRectifications
                      : state?.aiResults?.analysis_result?.Rectification ||
                        state?.aiResults?.Rectification ||
                        [];

                    updateState({
                      selectedRectifications: rectifications,
                      aiResults: {
                        ...(state?.aiResults || {}),
                        analysis_result: {
                          ...(state?.aiResults?.analysis_result || {}),
                          Rectification: rectifications,
                        },
                      },
                    });

                    setStep(2);
                  }}
                >
                  Skip Analyzing
                </Button>
              </>
            )}
            {currentStep === 2 && (
              <>
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={handleAnalyze}>
                  Get Rectifications with AI
                </Button>
                <Button
                  onClick={() => {
                    if (!state?.selectedRectifications?.length) {
                      toast.error("Add at least one rectification item");
                      return;
                    }
                    handleSorAnalyze();
                  }}
                >
                  Get SOR with AI
                </Button>
                <Button
                  onClick={() => {
                    const rectifications = state?.selectedRectifications?.length
                      ? state.selectedRectifications
                      : state?.aiResults?.analysis_result?.Rectification ||
                        state?.aiResults?.Rectification ||
                        [];

                    updateState({
                      selectedRectifications: rectifications,
                      aiResults: {
                        ...(state?.aiResults || {}),
                        analysis_result: {
                          ...(state?.aiResults?.analysis_result || {}),
                          Rectification: rectifications,
                        },
                      },
                    });
                    if (!state?.selectedSOR?.length) {
                      toast.error("Add at least one SOR item");
                      return;
                    }
                    setStep(3);
                  }}
                >
                  Preview
                </Button>
              </>
            )}

            {currentStep === 3 && (
              <>
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back to Edit
                </Button>

                <Button onClick={handleSave}>Confirm & Save</Button>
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
            <span className="font-semibold text-foreground">
              Important:
            </span>{" "}
            Once saved, this analysis will be locked and you will not be able to
            edit it further for this defect.
          </>
        }
      />
    </>
  );
}
