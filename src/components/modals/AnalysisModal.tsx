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

  useEffect(() => {
    if (!isOpen) return;

    setState({
      image: initialState?.image || null,
      aiResults: initialState?.aiResults || null,
      selectedRectifications: initialState?.selectedRectifications || [],
      selectedSOR: initialState?.selectedSOR || [],
    });

    setStep(initialState?.aiResults ? 2 : 1);
  }, [isOpen]);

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

      const analysis = res?.data?.analysis_result;

      updateState({
        aiResults: res?.data,
        selectedRectifications: analysis?.Rectification || [],
        selectedSOR: (analysis?.SOR || []).map(
          (s, i) => s.id ?? String(i)
        ),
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
  };

  if (!checklistItem || !assetInfo) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden">

          {/* HEADER */}
          <DialogHeader className="p-6">
            <div className="flex justify-between">
              <DialogTitle>{checklistItem.label}</DialogTitle>
              <Badge variant="destructive">
                <XCircle className="h-3 w-3 mr-1" /> Fail
              </Badge>
            </div>

            <div className="flex items-center gap-2 text-xs mt-2">
              <Package className="h-3 w-3" />
              {assetInfo.code} | {assetInfo.type}
            </div>
          </DialogHeader>

          <Separator />

          {/* STEP INDICATOR */}
          <div className="px-6 py-3 flex gap-2 text-xs">
            <span className={step >= 1 ? "font-bold" : ""}>Upload</span> →
            <span className={step >= 2 ? "font-bold" : ""}>Analyze</span> →
            <span className={step === 3 ? "font-bold" : ""}>Preview</span>
          </div>

          <Separator />

          {/* BODY */}
          <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">

            {/* STEP 1 */}
            {step === 1 && (
              <>
                <ImageUpload
                  file={state.image}
                  onChange={(file) =>
                    updateState({ image: file, aiResults: null })
                  }
                />
              </>
            )}

            {/* STEP 2 */}
            {step === 2 && state.aiResults && (
              <AnalysisPreview
                aiResults={state.aiResults}
                selectedRectifications={state.selectedRectifications}
                selectedSOR={state.selectedSOR}
                onChange={({ rectifications, sor }) => {
                  if (rectifications)
                    updateState({ selectedRectifications: rectifications });
                  if (sor) updateState({ selectedSOR: sor });
                }}
              />
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="text-center text-sm">
                ✅ Analysis saved successfully
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing...
              </div>
            )}
          </div>

          <Separator />

          {/* FOOTER */}
          <DialogFooter className="p-4 flex justify-between">

            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>

            {step === 1 && (
              <Button onClick={handleAnalyze}>
                Analyze
              </Button>
            )}

            {step === 2 && (
              <Button onClick={handleSave}>
                Save
              </Button>
            )}

            {step === 3 && (
              <Button onClick={onClose}>
                Close
              </Button>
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