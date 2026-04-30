import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Package, XCircle } from "lucide-react";

import { ConfirmActionModal } from "./ConfirmActionModal";
import { toast } from "../ui/sonner";

export interface AnalysisState {
  image: any;
  aiResults: any;
  selectedRectifications: string[];
  selectedSOR: string[];
}

export interface AssetInfoContext {
  code: string;
  type: string;
  label?: string;
  status: string;
}

export interface ChecklistItemContext {
  id: string;
  label: string;
  description: string;
}

interface AnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (checklistId: string, state: AnalysisState) => void;
  checklistItem: ChecklistItemContext | null;
  assetInfo: AssetInfoContext | null;
  initialState?: AnalysisState;
  renderUploadAndAnalysis: (
    modalState: AnalysisState,
    updateModalState: (updates: Partial<AnalysisState>) => void
  ) => React.ReactNode;
  renderFooterActions?: (
    modalState: AnalysisState,
    updateModalState: (updates: Partial<AnalysisState>) => void
  ) => React.ReactNode;
}

export function AnalysisModal({
  isOpen,
  onClose,
  onSave,
  checklistItem,
  assetInfo,
  initialState,
  renderUploadAndAnalysis,
  renderFooterActions
}: AnalysisModalProps) {
  const [state, setState] = useState<AnalysisState>({
    image: null,
    aiResults: null,
    selectedRectifications: [],
    selectedSOR: [],
  });
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (!isOpen || !checklistItem) return;
    setState({
      image: initialState?.image || null,
      aiResults: initialState?.aiResults || null,
      selectedRectifications: initialState?.selectedRectifications || [],
      selectedSOR: initialState?.selectedSOR || [],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, checklistItem?.id]);

  const handleStateUpdate = (updates: Partial<AnalysisState>) => {
    setState((prev) => ({ ...prev, ...updates }));
  };

  const handleSaveClick = () => {
    const hasRectifications = (state.selectedRectifications?.length || 0) > 0;
    const hasSOR = (state.selectedSOR?.length || 0) > 0;

    // Block confirm modal
    if (!hasRectifications && !hasSOR) {
      toast.error("Please select at least one Rectification or SOR before saving.");
      return;
    }

    setShowConfirm(true);
  };

  const confirmFinalSave = () => {
    if (checklistItem) {
      onSave(checklistItem.id, state);
    }
    setShowConfirm(false);
    onClose();
  };

  if (!checklistItem || !assetInfo) return null;

  const statusVariant =
    assetInfo.status === "compliant"
      ? "default"
      : assetInfo.status === "not_inspected" || assetInfo.status === "not inspected"
        ? "secondary"
        : "destructive";

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="w-[95vw] max-w-5xl max-h-[95vh] flex flex-col gap-0 p-0 overflow-hidden rounded-xl shadow-2xl border border-border/60">

          {/* ── HEADER ── */}
          <DialogHeader className="px-7 pt-7 pb-5 space-y-4 bg-background">
            <div className="flex items-start gap-2">
              <Badge
                variant="destructive"
                className="shrink-0 mt-0.5 gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide rounded-md"
              >
                <XCircle className="h-3 w-3" />
                Fail
              </Badge>
              {/* Title row */}
              <div >
                <DialogTitle className="text-[17px] font-semibold leading-snug tracking-tight text-foreground">
                  {checklistItem.label}
                </DialogTitle>
                <p className="text-xs"> {checklistItem.description}</p>
              </div>

            </div>
            {/* Asset info row */}
            <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-lg bg-muted/50 border border-border/50">
              <div className="flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-muted-foreground/70" />
                <span className="text-[13px] font-semibold text-foreground tracking-tight">{assetInfo.code}</span>
              </div>

              <span className="text-muted-foreground/30 text-xs select-none">|</span>

              <span className="text-[12px] text-muted-foreground capitalize">
                {assetInfo.type.replace(/_/g, " ")}
              </span>

              {assetInfo.label && (
                <>
                  <span className="text-muted-foreground/30 text-xs select-none">|</span>
                  <span className="text-[12px] text-muted-foreground">{assetInfo.label}</span>
                </>
              )}

              <Badge
                variant={statusVariant}
                className="ml-auto capitalize text-[11px] font-medium bg-red-100 px-2.5 py-0.5 rounded-md"
              >
                {assetInfo.status.replace(/_/g, " ")}
              </Badge>
            </div>
          </DialogHeader>

          <Separator className="opacity-60" />

          {/* ── BODY (scrollable) ── */}
          <div className="flex-1 overflow-y-auto px-7 py-6 bg-background">
            <div className="flex flex-col items-center justify-center min-h-[90px] space-y-4">
              {renderUploadAndAnalysis(state, handleStateUpdate)}
            </div>
          </div>

          <Separator className="opacity-60" />

          {/* ── FOOTER ── */}
          <DialogFooter className="px-7 py-4 bg-muted/30 flex flex-row justify-end gap-2.5">
            <Button
              variant="outline"
              onClick={onClose}
              className="h-9 px-5 text-sm font-medium rounded-lg border-border/70 hover:bg-muted/60"
            >
              Cancel
            </Button>
            {renderFooterActions?.(state, handleStateUpdate)}
            {state.aiResults?.analysis_result && (
              <Button
                onClick={handleSaveClick}
                className="h-9 px-5 text-sm font-medium rounded-lg shadow-sm"
              >
                Save
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmActionModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={confirmFinalSave}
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
        confirmText="Confirm & Save"
        cancelText="Go Back"
      />
    </>
  );
}