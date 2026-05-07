import { useRef, useState, useEffect } from "react";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2, XCircle, Minus, Loader2, RotateCcw } from "lucide-react";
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
    onConfirm: (signatureDataUrl: string) => void;
    isSubmitting?: boolean;
    checklistSections: ChecklistSummarySection[];
    assetCode?: string;
    assetType?: string;
}

const valueConfig = {
    pass: {
        icon: CheckCircle2,
        label: "Pass",
        className: "text-green-600",
        badgeClass: "bg-green-50 text-green-700 border-green-200",
    },
    fail: {
        icon: XCircle,
        label: "Fail",
        className: "text-destructive",
        badgeClass: "bg-destructive/10 text-destructive border-destructive/20",
    },
    na: {
        icon: Minus,
        label: "N/A",
        className: "text-muted-foreground",
        badgeClass: "bg-muted text-muted-foreground border-border",
    },
};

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
    const [sections, setSections] = useState(checklistSections);

    useEffect(() => {
        if (!isOpen) return;

        setSections(
            checklistSections.map(section => ({
                ...section,
                items: section?.items.map(item => ({
                    ...item,
                    confirmed: false,
                })),
            }))
        );
    }, [isOpen]);

    const toggleItem = (sectionCode: string, itemId: string) => {
        setSections(prev =>
            prev.map(section =>
                section?.code !== sectionCode
                    ? section
                    : {
                        ...section,
                        items: section?.items.map(item =>
                            item?.id === itemId
                                ? { ...item, confirmed: !item?.confirmed }
                                : item
                        ),
                    }
            )
        );
    };

    const handleConfirm = () => {
        if (!sigCanvas.current || !hasSignature) return;
        if (sigCanvas.current.isEmpty()) {
            setHasSignature(false);
            return;
        }

        const allConfirmed = sections.every(section =>
            section?.items.every(item => item?.confirmed)
        );

        if (!allConfirmed) return;

        const dataUrl = sigCanvas.current
            .getCanvas()
            .toDataURL("image/png");

        onConfirm(dataUrl);
    };

    const toggleConfirmAll = (sectionCode: string) => {
        setSections(prev =>
            prev.map(section => {
                if (section?.code !== sectionCode) return section;

                const allConfirmed = section?.items.every(i => i?.confirmed);

                return {
                    ...section,
                    items: section?.items.map(item => ({
                        ...item,
                        confirmed: !allConfirmed, // toggle
                    })),
                };
            })
        );
    };
    const passCount = checklistSections.reduce((sum, s) => sum + s?.items.filter((i) => i?.value === "pass").length, 0);
    const failCount = checklistSections.reduce((sum, s) => sum + s?.items.filter((i) => i?.value === "fail").length, 0);
    const naCount = checklistSections.reduce((sum, s) => sum + s?.items.filter((i) => i?.value === "na").length, 0);
    const isSectionFullyConfirmed = (section: ChecklistSummarySection) =>
        section?.items.every(item => item?.confirmed);

    const allConfirmed = sections.every(section =>
        section.items.every(item => item.confirmed)
    );

    return (
        <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="w-[95vw] max-w-2xl h-[90vh] max-h-[90vh] flex flex-col overflow-hidden [&>button]:hidden rounded-md">

                {/* HEADER */}
                <DialogHeader className="px-5 pt-5 pb-3 shrink-0">
                    <DialogTitle className="text-base">Submit Survey</DialogTitle>
                    {(assetCode || assetType) && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {assetCode} {assetType && `· ${assetType}`}
                        </p>
                    )}
                </DialogHeader>

                <Separator />

                <ScrollArea className="flex-1 min-h-0">
                    <div className="px-5 py-4 space-y-5">

                        {/* Summary stats */}
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                { label: "Pass", count: passCount, cls: "text-green-600 bg-green-50 border-green-200" },
                                { label: "Fail", count: failCount, cls: "text-destructive bg-destructive/5 border-destructive/20" },
                                { label: "N/A", count: naCount, cls: "text-muted-foreground bg-muted border-border" },
                            ].map(({ label, count, cls }) => (
                                <div
                                    key={label}
                                    className={cn("rounded-md border px-3 py-2 text-center", cls)}
                                >
                                    <p className="text-lg font-semibold">{count}</p>
                                    <p className="text-[10px] font-medium uppercase tracking-wide opacity-80">{label}</p>
                                </div>
                            ))}
                        </div>

                        {/* Checklist breakdown */}
                        <div className="space-y-3">
                            <p className="text-xs font-semibold text-primary">Checklist Summary</p>

                            {sections.map((section) => (
                                <div key={section?.code} className="rounded-md border overflow-hidden">
                                    <div className="px-3 py-2 flex items-center justify-between bg-muted/40 border-b">
                                        <p className="text-xs font-medium">{section?.name}</p>
                                        <button
                                            onClick={() => toggleConfirmAll(section?.code)}
                                            className={cn(
                                                "text-[11px] px-2 py-1 rounded border transition",
                                                isSectionFullyConfirmed(section)
                                                    ? "bg-primary/50 text-primary-foreground border-red-200 hover:bg-primary/70"
                                                    : "bg-primary/60 text-primary-foreground hover:bg-primary/70"
                                            )}
                                        >
                                            {isSectionFullyConfirmed(section) ? "Unconfirm All" : "Confirm All"}
                                        </button>
                                    </div>

                                    <div className="divide-y">
                                        {section?.items.map((item) => {
                                            const config = item?.value ? valueConfig[item?.value] : null;
                                            const Icon = config?.icon;
                                            return (
                                                <div key={item?.id} className="flex items-center justify-between px-3 py-2 gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={!!item?.confirmed}
                                                        onChange={() => toggleItem(section?.code, item?.id)}
                                                        className="h-4 w-4"
                                                    />
                                                    <span className="text-xs text-muted-foreground flex-1 leading-snug">
                                                        {item?.label}
                                                    </span>
                                                    {config && Icon ? (
                                                        <div className={cn("flex items-center gap-1 shrink-0", config?.className)}>
                                                            <Icon className="w-3.5 h-3.5" />
                                                            <span className="text-[10px] font-medium">{config?.label}</span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[10px] text-muted-foreground shrink-0">—</span>
                                                    )}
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
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                                Sign below to confirm the accuracy of this survey before submission.
                            </p>
                            <div className={cn(
                                "rounded-md border overflow-hidden transition-colors",
                                hasSignature ? "border-primary" : "border-dashed border-border"
                            )}>
                                <div
                                    className={cn(
                                        "rounded-md border overflow-hidden transition-colors p-2 bg-white",
                                        hasSignature ? "border-primary" : "border-dashed border-border"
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
                                     <button
                                         type="button"
                                         onClick={() => {
                                             sigCanvas.current?.clear();
                                             setHasSignature(false);
                                         }}
                                         className="mt-2 text-sm text-red-600 hover:underline"
                                     >
                                         Clear Signature
                                     </button>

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

                    </div>
                </ScrollArea>

                <Separator />

                {/* FOOTER */}
                <DialogFooter className="px-5 py-4 shrink-0 flex flex-row gap-2">
                    <Button variant="outline" onClick={onClose} disabled={isSubmitting} className="flex-1">
                        Cancel
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={!hasSignature || isSubmitting || !allConfirmed}
                        className="flex-1"
                    >
                        {isSubmitting ? (
                            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Submitting…</>
                        ) : (
                            <><CheckCircle2 className="h-4 w-4 mr-2" />Submit Survey</>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
