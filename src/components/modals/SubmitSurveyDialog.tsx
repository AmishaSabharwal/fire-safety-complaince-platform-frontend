import { useRef, useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CheckCircle2,
  XCircle,
  Minus,
  Loader2,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import SignatureCanvas from "react-signature-canvas";

interface ChecklistSummaryItem {
  id: string;
  label: string;
  value: "pass" | "fail" | "na" | "";
  confirmed?: boolean;
}

interface ChecklistSummarySection {
  code: string;
  name: string;
  items: ChecklistSummaryItem[];
}

interface SubmitSurveyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (signatureDataUrl: string, notes: string) => void;
  isSubmitting?: boolean;
  checklistSections: ChecklistSummarySection[];
  assetCode?: string;
  assetType?: string;
}

export function SubmitSurveyDialog({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
  checklistSections,
  assetCode,
  assetType,
}: SubmitSurveyDialogProps) {
  const sigCanvas = useRef<SignatureCanvas | null>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [notes, setNotes] = useState("");
  const [sections, setSections] = useState(checklistSections);

  useEffect(() => {
    if (!isOpen) return;

    setSections(
      checklistSections.map((section) => ({
        ...section,
        items: section?.items.map((item) => ({
          ...item,
          confirmed: false,
        })),
      })),
    );
    setNotes("");
  }, [isOpen, checklistSections]);

  const toggleItem = (sectionCode: string, itemId: string) => {
    setSections((prev) =>
      prev.map((section) =>
        section?.code !== sectionCode
          ? section
          : {
              ...section,
              items: section?.items.map((item) =>
                item?.id === itemId
                  ? { ...item, confirmed: !item?.confirmed }
                  : item,
              ),
            },
      ),
    );
  };

  const handleConfirm = () => {
    if (!sigCanvas.current || !hasSignature) return;
    if (sigCanvas.current.isEmpty()) {
      setHasSignature(false);
      return;
    }

    const allConfirmed = sections.every((section) =>
      section?.items.every((item) => item?.confirmed),
    );

    if (!allConfirmed) return;

    const dataUrl = sigCanvas.current.getCanvas().toDataURL("image/png");

    onConfirm(dataUrl, notes);
  };

  const toggleConfirmAll = (sectionCode: string) => {
    setSections((prev) =>
      prev.map((section) => {
        if (section?.code !== sectionCode) return section;

        const allConfirmed = section?.items.every((i) => i?.confirmed);

        return {
          ...section,
          items: section?.items.map((item) => ({
            ...item,
            confirmed: !allConfirmed, // toggle
          })),
        };
      }),
    );
  };

  const isSectionFullyConfirmed = (section: ChecklistSummarySection) =>
    section?.items.every((item) => item?.confirmed);

  const allConfirmed = sections.every((section) =>
    section.items.every((item) => item.confirmed),
  );

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[95vw] max-w-2xl h-[90vh] max-h-[90vh] flex flex-col overflow-hidden [&>button]:hidden rounded-md">
        {/* HEADER */}
        <DialogHeader className="px-5 pt-5 pb-3 shrink-0">
          <DialogTitle className="text-xl font-bold">Submit Survey</DialogTitle>
          {(assetCode || assetType) && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {assetCode} {assetType && `· ${assetType}`}
            </p>
          )}
        </DialogHeader>

        <Separator />

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-5 py-4 space-y-5">
            {/* Checklist breakdown */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-primary">
                Checklist Summary
              </p>

              {sections.map((section) => (
                <div
                  key={section?.code}
                  className="rounded-md border overflow-hidden"
                >
                  <div className="px-3 py-2 flex items-center justify-between bg-muted/40 border-b">
                    <p className="text-xs font-medium">{section?.name}</p>
                    <button
                      onClick={() => toggleConfirmAll(section?.code)}
                      className={cn(
                        "text-[11px] px-2 py-1 rounded border transition",
                        isSectionFullyConfirmed(section)
                          ? "bg-primary/50 text-primary-foreground border-red-200 hover:bg-primary/70"
                          : "bg-primary/60 text-primary-foreground hover:bg-primary/70",
                      )}
                    >
                      {isSectionFullyConfirmed(section)
                        ? "Unselected All"
                        : "Select All"}
                    </button>
                  </div>

                  <div className="divide-y">
                    {section?.items.map((item) => {
                      return (
                        <div
                          key={item?.id}
                          className="flex items-center justify-between px-3 py-2 gap-3"
                        >
                          <input
                            type="checkbox"
                            checked={!!item?.confirmed}
                            onChange={() => toggleItem(section?.code, item?.id)}
                            className="h-4 w-4"
                          />
                          <span className="text-xs text-muted-foreground flex-1 leading-snug">
                            {item?.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Signature */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-primary">Signature</p>
                <button
                  type="button"
                  onClick={() => {
                    sigCanvas.current?.clear();
                    setHasSignature(false);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-500 bg-transparent border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                >
                  Clear Signature
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Sign below to confirm the accuracy of this survey before
                submission.
              </p>
              <div
                className={cn(
                  "rounded-md border overflow-hidden transition-colors",
                  hasSignature
                    ? "border-primary"
                    : "border-dashed border-border",
                )}
              >
                <div
                  className={cn(
                    "rounded-md border overflow-hidden transition-colors p-2 bg-white",
                    hasSignature
                      ? "border-primary"
                      : "border-dashed border-border",
                  )}
                >
                  <SignatureCanvas
                    ref={sigCanvas}
                    penColor="black"
                    canvasProps={{
                      className: "w-full h-36",
                    }}
                    onEnd={() => setHasSignature(true)}
                  />
                </div>

                {!hasSignature && (
                  <div className="absolute pointer-events-none inset-0 flex items-center justify-center">
                    <span className="text-xs text-muted-foreground/50 select-none">
                      Sign here
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-primary">Notes</p>
              </div>
              <textarea
                className="w-full min-h-[120px] text-sm p-3 rounded-md border border-input bg-transparent shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Any additional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        </ScrollArea>

        <Separator />

        {/* FOOTER */}
        <DialogFooter className="px-5 py-4 shrink-0 flex flex-row gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!hasSignature || isSubmitting || !allConfirmed}
            className="flex-1"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting…
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Submit Survey
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
