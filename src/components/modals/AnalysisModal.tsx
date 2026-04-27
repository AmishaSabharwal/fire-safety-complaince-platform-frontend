import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package } from "lucide-react";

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
}

interface AnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (checklistId: string, state: AnalysisState) => void;
  checklistItem: ChecklistItemContext | null;
  assetInfo: AssetInfoContext | null;
  initialState?: AnalysisState;
  // Render prop to seamlessly reuse existing upload and analysis UI without changing underlying logic
  renderUploadAndAnalysis: (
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
}: AnalysisModalProps) {
  // Local state for the modal, pre-filled if reopening
  const [state, setState] = useState<AnalysisState>({
    image: null,
    aiResults: null,
    selectedRectifications: [],
    selectedSOR: [],
  });

  // Load persisted state when modal opens
  useEffect(() => {
    // Important: don't re-initialize state on every parent re-render while open.
    // Parent often passes a new `initialState` object each render, which would wipe out
    // freshly analyzed results before they can render.
    if (!isOpen || !checklistItem) return;

    setState({
      image: initialState?.image || null,
      aiResults: initialState?.aiResults || null,
      selectedRectifications: initialState?.selectedRectifications || [],
      selectedSOR: initialState?.selectedSOR || [],
    });
    // Intentionally exclude `initialState` from deps so we only reset on open/item change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, checklistItem?.id]);

  const handleStateUpdate = (updates: Partial<AnalysisState>) => {
    setState((prev) => ({ ...prev, ...updates }));
  };

  const handleSave = () => {
    if (checklistItem) {
      onSave(checklistItem.id, state);
    }
    onClose();
  };

  if (!checklistItem || !assetInfo) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl leading-tight">{checklistItem.label}</DialogTitle>
        </DialogHeader>

        {/* B. Asset Info Context */}
        <div className="flex flex-wrap items-center gap-3 p-3 mt-2 bg-muted/50 rounded-lg text-sm">
          <div className="flex items-center gap-1.5">
            <Package className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{assetInfo.code}</span>
          </div>
          <Badge variant="outline" className="capitalize">
            {assetInfo.type.replace(/_/g, " ")}
          </Badge>
          {assetInfo.label && (
            <span className="text-muted-foreground">{assetInfo.label}</span>
          )}
          <Badge
            variant={assetInfo.status === "compliant" ? "default" : "destructive"}
            className="ml-auto capitalize"
          >
            {assetInfo.status.replace(/_/g, " ")}
          </Badge>
        </div>

        {/* C & D. Reused Upload & Analysis functionality injected here */}
        <div className="space-y-4 py-4">
          {renderUploadAndAnalysis(state, handleStateUpdate)}
        </div>

        {/* E. Save Button */}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
