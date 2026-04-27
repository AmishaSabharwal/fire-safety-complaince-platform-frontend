import { ChecklistItem } from "@/lib/inspectionChecklists";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Check, X, Minus, Info, Loader2, Upload, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useState, useEffect } from "react";
import { Button } from "../ui/button";
import { getDefectAnalysis } from "@/services/surveys";
import { AnalysisModal } from "../modals/AnalysisModal";
import { toast } from "sonner";

type ChecklistValue = "pass" | "fail" | "na" | "";

interface ChecklistSectionProps {
  title: string;
  description?: string;
  items: ChecklistItem[];
  values: Record<string, ChecklistValue>;
  onChange: (itemId: string, value: ChecklistValue) => void;
  disabled?: boolean;
  isCustom?: boolean;
  editableRectification: Record<string, string>;
  setEditableRectification: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  editableSOR: Record<string, string>;
  setEditableSOR: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onAiResult?: (itemId: string, result: any, label: string) => void;
  aiResultsFromParent?: Record<string, any>;
  assetInfo?: {
    code: string;
    type: string;
    label?: string;
    status: string;
  };
  surveyId?: string | null;
  onSaveDraft?: () => void; 
}

export function ChecklistSection({
  title,
  description,
  items,
  values,
  onChange,
  disabled,
  isCustom,
  editableRectification,
  setEditableRectification,
  editableSOR,
  setEditableSOR,
  onAiResult,
  aiResultsFromParent,
  assetInfo,
  surveyId,
  onSaveDraft,
}: ChecklistSectionProps) {
  const checkedCount = items.filter((item) => values[item?.id] && values[item?.id] !== "").length;
  const failCount = items.filter((item) => values[item?.id] === "fail").length;
  const progressPercent = items.length > 0 ? (checkedCount / items.length) * 100 : 0;
  const [images, setImages] = useState<Record<string, File | null>>({});
  const [loadingItems, setLoadingItems] = useState<Record<string, boolean>>({});
  const [aiResults, setAiResults] = useState<Record<string, any>>({});
  const [activeItem, setActiveItem] = useState<ChecklistItem | null>(null);
  const closedBySaveRef = useRef(false);
  const [expandedFailItems, setExpandedFailItems] = useState<Record<string, boolean>>({});

  // Auto-expand all fail items by default when in report view (disabled mode)
  useEffect(() => {
    if (disabled && items && Object.keys(values).length > 0) {
      setExpandedFailItems(prev => {
        const next = { ...prev };
        let changed = false;
        items.forEach(item => {
          if (values[item.id] === "fail" && !next[item.id]) {
            next[item.id] = true;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, [disabled, items, values]);
  const isFromSaved = (itemId: string) => !!aiResultsFromParent?.[itemId] && !aiResults[itemId];
  const isReadOnly = (itemId: string) => !!disabled || isFromSaved(itemId);
  const localAiResults = aiResults;
  const mergedAiResults = {
    ...aiResultsFromParent,
    ...localAiResults,
  };

  const getSavedSummary = (item: ChecklistItem) => {
    let res = mergedAiResults?.[item.id];
    if (!res && item.label) {
      res = mergedAiResults?.[item.label] || mergedAiResults?.[item.label.trim()] || mergedAiResults?.[item.label.trim().toLowerCase()];
      if (!res) {
        // Fallback: search values manually by case-insensitive match
        const foundKey = Object.keys(mergedAiResults || {}).find(
          k => k.toLowerCase() === item.label.trim().toLowerCase()
        );
        if (foundKey) res = mergedAiResults[foundKey];
      }
    }
    if (!res) return null;

    const analysis = res.analysis_result || res;
    const imageUrl = res.image_url;

    const rectifications: string[] = Array.isArray(analysis?.Rectification) 
      ? analysis.Rectification 
      : (Array.isArray(analysis?.rectification) ? analysis.rectification : []);
      
    const sorList: any[] = Array.isArray(analysis?.SOR) 
      ? analysis.SOR 
      : (Array.isArray(analysis?.sor) ? analysis.sor : []);

    if (rectifications.length === 0 && sorList.length === 0 && !imageUrl) return null;
    return { rectifications, sorList, imageUrl };
  };

  const getDraftSummary = (item: ChecklistItem) => {
    const rectifications = (editableRectification[item.id] || "").split("\n").filter(Boolean);
    const selectedSORIds = new Set((editableSOR[item.id] || "").split("\n").filter(Boolean));

    let res = mergedAiResults?.[item.id];
    if (!res && item.label) {
      res = mergedAiResults?.[item.label] || mergedAiResults?.[item.label.trim()] || mergedAiResults?.[item.label.trim().toLowerCase()];
      if (!res) {
        // Fallback: search values manually by case-insensitive match
        const foundKey = Object.keys(mergedAiResults || {}).find(
          k => k.toLowerCase() === item.label.trim().toLowerCase()
        );
        if (foundKey) res = mergedAiResults[foundKey];
      }
    }
    const analysis = res?.analysis_result || res;
    const imageUrl = res?.image_url;
    
    const analysisSorList: any[] = Array.isArray(analysis?.SOR) 
      ? analysis.SOR 
      : (Array.isArray(analysis?.sor) ? analysis.sor : []);

    const sorList = analysisSorList.filter((sor: any, idx: number) =>
      selectedSORIds.has(String(sor?.id ?? idx))
    );

    if (rectifications.length === 0 && sorList.length === 0 && !imageUrl) return null;
    return { rectifications, sorList, imageUrl };
  };


  const handleToggle = (itemId: string, newValue: ChecklistValue) => {
    if (disabled) return;
    const current = values[itemId] || "";
    onChange(itemId, current === newValue ? "" : newValue);
  };

  const updateImage = (itemId: string, file: File | null) => {
    setImages((prev) => ({ ...prev, [itemId]: file }));
  };

  const handleFileUpload = async (itemId: string, file: File, label: string) => {
    try {
      setLoadingItems((prev) => ({ ...prev, [itemId]: true }));

      const formData = new FormData();
      formData.append("image", file);
      formData.append("checklist_item", label);

      if (!surveyId) {
        toast.error("Please save the inspection first before analyzing an image.");
        return;
      }

      const data = await getDefectAnalysis(surveyId, file, label);

      setAiResults((prev) => ({ ...prev, [itemId]: data }));
      onAiResult?.(itemId, data, label);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingItems((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h4 className="text-sm font-medium truncate">{title}</h4>
          {isCustom && (
            <Badge variant="outline" className="text-[10px] shrink-0">Custom</Badge>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {failCount > 0 && (
            <Badge variant="destructive" className="text-[10px]">
              {failCount} fail{failCount !== 1 ? "s" : ""}
            </Badge>
          )}
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {checkedCount}/{items.length}
          </span>
        </div>
      </div>

      <Progress value={progressPercent} className="h-1.5" />

      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}

      <div className="space-y-1">
        {items?.map((item) => {
          const val = values[item?.id] || "";
          const isFail = val === "fail";
          const isExpanded = isFail && !!expandedFailItems[item?.id];
          const detailsId = `checklist-fail-details-${item.id}`;
          return (
            <div key={item?.id} className="space-y-1">
              <div
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                  val === "pass" && "bg-emerald-50 dark:bg-emerald-950/20",
                  val === "fail" && "bg-red-50 dark:bg-red-950/20",
                  val === "na" && "bg-muted/50"
                )}
              >
                <div className="flex gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleToggle(item?.id, "pass")}
                    className={cn(
                      "h-7 w-7 rounded-md flex items-center justify-center transition-all border",
                      val === "pass"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "border-border hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-muted-foreground",
                      disabled && "opacity-50 cursor-not-allowed"
                    )}
                    aria-label="Pass"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      const wasFail = values[item?.id] === "fail";
                      handleToggle(item?.id, "fail");
                      if (!wasFail) {
                        setExpandedFailItems((prev) => ({ ...prev, [item.id]: true }));
                        setActiveItem(item);
                      } else {
                        setExpandedFailItems((prev) => ({ ...prev, [item.id]: false }));
                      }
                    }}
                    className={cn(
                      "h-7 w-7 rounded-md flex items-center justify-center transition-all border",
                      val === "fail"
                        ? "bg-red-600 text-white border-red-600 shadow-sm"
                        : "border-border hover:border-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-muted-foreground",
                      disabled && "opacity-50 cursor-not-allowed"
                    )}
                    aria-label="Fail"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleToggle(item?.id, "na")}
                    className={cn(
                      "h-7 w-7 rounded-md flex items-center justify-center transition-all border",
                      val === "na"
                        ? "bg-muted text-foreground border-border shadow-sm"
                        : "border-border hover:bg-muted text-muted-foreground",
                      disabled && "opacity-50 cursor-not-allowed"
                    )}
                    aria-label="N/A"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="flex-1 min-w-0 text-sm leading-tight">{item?.label}</span>
                {(item?.description || item?.regulatoryRef) && (
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="left" className="max-w-xs text-xs">
                        {item?.description && <p>{item?.description}</p>}
                        {item?.regulatoryRef && (
                          <p className="mt-1 font-medium text-muted-foreground">{item?.regulatoryRef}</p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
                {isFail && (
                  <button
                    type="button"
                    onClick={() => setExpandedFailItems((prev) => ({ ...prev, [item.id]: !isExpanded }))}
                    className={cn(
                      "h-7 w-7 rounded-md flex items-center justify-center transition-all border",
                      "border-border hover:bg-muted text-muted-foreground"
                    )}
                    aria-label={isExpanded ? "Collapse details" : "Expand details"}
                    aria-expanded={isExpanded}
                    aria-controls={detailsId}
                  >
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                )}
              </div>
              {isFail && isExpanded && (
                <div id={detailsId} className="ml-10 mt-2 flex flex-col gap-2 items-start">
                  {!isReadOnly(item?.id) && !aiResultsFromParent?.[item?.id] && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => setActiveItem(item)}
                    >
                      {mergedAiResults[item?.id] ? "View/Edit Analysis" : "Upload & Analyze"}
                    </Button>
                  )}

                  {/* While editing (draft), show a tiny selection summary */}
                  {(editableRectification[item?.id] || editableSOR[item?.id]) && !isReadOnly(item?.id) && (
                    <div className="text-xs text-muted-foreground flex gap-3">
                      {editableRectification[item?.id] && (
                        <span className="flex items-center gap-1"><Check className="h-3 w-3 text-primary" /> {editableRectification[item?.id].split("\n").filter(Boolean).length} Rectification(s)</span>
                      )}
                      {editableSOR[item?.id] && (
                        <span className="flex items-center gap-1"><Check className="h-3 w-3 text-primary" /> {editableSOR[item?.id].split("\n").filter(Boolean).length} SOR(s)</span>
                      )}
                    </div>
                  )}

                  {/* After completion / revisit: show the saved selections as a read-only summary under the checklist item */}
                  {/* Show summary both during draft (after modal Save) and after revisit */}
                  {(() => {
                    const readOnly = isReadOnly(item?.id);
                    const summary = readOnly ? getSavedSummary(item) : getDraftSummary(item);
                    if (!summary) return null;

                    const { rectifications, sorList, imageUrl } = summary;

                    return (
                      <div className="w-full max-w-3xl space-y-4">
                        {imageUrl && (
                          <div className="relative w-full max-w-sm aspect-video rounded-lg overflow-hidden border border-border/50 bg-muted/30 group">
                            <img 
                              src={imageUrl} 
                              alt="Analyzed Defect" 
                              className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                          </div>
                        )}
                        {rectifications.length > 0 && (
                          <div>
                            <div className="font-semibold text-primary mb-1 text-xs">Rectifications</div>
                            <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                              {rectifications.map((opt, i) => (
                                <li key={i}>{opt}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {sorList.length > 0 && (
                          <div>
                            <div className="font-semibold text-primary mb-1 text-xs">SOR</div>
                            <div className="rounded-md border border-border overflow-hidden">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="bg-muted/50 border-b border-border">
                                    <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Code</th>
                                    <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Description</th>
                                    <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Category</th>
                                    <th className="text-right px-3 py-1.5 font-medium text-muted-foreground">Price</th>
                                    <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Unit</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {sorList.map((sor: any, idx: number) => (
                                    <tr key={sor?.id ?? sor?.sor_code ?? idx} className="border-b border-border last:border-0">
                                      <td className="px-3 py-1.5 font-mono text-muted-foreground">{sor?.sor_code ?? sor?.code ?? String(sor)}</td>
                                      <td className="px-3 py-1.5">{sor?.short_description ?? sor?.description ?? ""}</td>
                                      <td className="px-3 py-1.5 text-muted-foreground capitalize">{(sor?.category || "").replace(/_/g, " ")}</td>
                                      <td className="px-3 py-1.5 text-right font-medium">
                                        {sor?.price != null ? `£${sor?.price}` : ""}
                                      </td>
                                      <td className="px-3 py-1.5 text-muted-foreground">{sor?.unit ?? ""}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                </div>
              )}

            </div>
          );
        })}
      </div>

      {/* Reusable Popup Modal for Analysis & Upload */}
      <AnalysisModal
        isOpen={!!activeItem}
        onClose={() => {
          const item = activeItem;
          const savedJustNow = closedBySaveRef.current;
          closedBySaveRef.current = false;

          setActiveItem(null);

          if (!item) return;
          if (savedJustNow) return;

          const itemId = item.id;
          const hasSavedAnalysis = !!mergedAiResults?.[itemId]?.analysis_result;
          const hasDraftSelections = !!editableRectification[itemId] || !!editableSOR[itemId];

          if (!hasSavedAnalysis && !hasDraftSelections) {
            setExpandedFailItems((prev) => ({ ...prev, [itemId]: false }));

            // reset the fail selection back to initial state
            if (values[itemId] === "fail") {
              onChange(itemId, "");
            }
          }

        }}

        checklistItem={activeItem ? { id: activeItem.id, label: activeItem.label } : null}
        assetInfo={assetInfo || { code: "N/A", type: "Unknown", status: "Unknown" }}
        initialState={activeItem ? {
          image: images[activeItem.id] || null,
          aiResults: mergedAiResults[activeItem.id] || null,
          selectedRectifications: editableRectification[activeItem.id] ? editableRectification[activeItem.id].split("\n").filter(Boolean) : [],
          selectedSOR: editableSOR[activeItem.id] ? editableSOR[activeItem.id].split("\n").filter(Boolean) : [],
        } : undefined}
        onSave={(checklistId, newState) => {
          const hasAnything =
            !!newState.image ||
            !!newState.aiResults ||
            (newState.selectedRectifications?.length || 0) > 0 ||
            (newState.selectedSOR?.length || 0) > 0;

          closedBySaveRef.current = hasAnything;

          if (newState.image) setImages(prev => ({ ...prev, [checklistId]: newState.image }));
          if (newState.aiResults) {
            setAiResults(prev => ({ ...prev, [checklistId]: newState.aiResults }));
            onAiResult?.(checklistId, newState.aiResults, activeItem?.label || "");
          }
          setEditableRectification(prev => ({ ...prev, [checklistId]: newState.selectedRectifications.join("\n") }));
          setEditableSOR(prev => ({ ...prev, [checklistId]: newState.selectedSOR.join("\n") }));
          if (onSaveDraft) {
            // We use a tiny timeout to ensure the state updates above are processed 
            // before the parent reads the data for saving.
            setTimeout(() => onSaveDraft(), 100);
          }
        }}
        renderUploadAndAnalysis={(modalState, updateModalState) => {
          const isAnalyzing = activeItem ? loadingItems[activeItem.id] : false;
          const readOnly = isReadOnly(activeItem?.id || "");

          return (
            <div className="space-y-4">
              {!readOnly && !modalState.aiResults?.analysis_result && (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const input = document.createElement("input");
                      input.type = "file";
                      input.accept = "image/*";
                      input.onchange = async (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file && activeItem && surveyId) {
                          updateModalState({ image: file });
                          setLoadingItems((prev) => ({ ...prev, [activeItem.id]: true }));
                          try {
                            const data = await getDefectAnalysis(surveyId, file, activeItem.label);
                            updateModalState({ aiResults: data });
                          } catch (err) {
                            console.error(err);
                          } finally {
                            setLoadingItems((prev) => ({ ...prev, [activeItem.id]: false }));
                          }
                        } else if (!surveyId) {
                          toast.error("Please save the inspection first before analyzing an image.");
                        }
                      };
                      input.click();
                    }}
                  >
                    {isAnalyzing ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...</>
                    ) : (
                      <><Upload className="h-4 w-4 mr-2" /> Upload Image</>
                    )}
                  </Button>
                  {modalState.image && !isAnalyzing && (
                    <span className="ml-3 text-xs text-muted-foreground">Image selected</span>
                  )}
                </div>
              )}
              {modalState.image && (
                <div className="flex justify-center">
                  <img
                    src={URL.createObjectURL(modalState.image)}
                    alt="Preview"
                    className="max-h-40 rounded-md border object-contain"
                  />
                </div>
              )}
              {isAnalyzing && (
                <div className="text-xs mt-1 animate-pulse text-muted-foreground">
                  Analyzing image with AI...
                </div>
              )}

              {/* Render AI Results from local Modal State */}
              {modalState.aiResults?.analysis_result && (
                <div className="space-y-4 mt-4">
                  {modalState.aiResults.analysis_result.Rectification?.length > 0 && (
                    <div>
                      <div className="font-semibold text-primary mb-2 text-xs">Rectifications</div>
                      <div className="space-y-1.5">
                        {readOnly ? (
                          <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                            {modalState.aiResults.analysis_result.Rectification.map((opt: string, i: number) => (
                              <li key={i} className="rounded-sm">{opt}</li>
                            ))}
                          </ul>
                        ) : (
                          modalState.aiResults.analysis_result.Rectification.map((option: string, idx: number) => {
                            const allSelected = modalState.selectedRectifications || [];
                            const isChecked = allSelected.some((s) => s.startsWith(option.slice(0, 20)));
                            const storedVersion = allSelected.find((s) => s.startsWith(option.slice(0, 20)));
                            const displayValue = storedVersion ?? option;

                            return (
                              <div key={idx} className={cn("flex items-start gap-2 rounded-md border px-3 py-2 transition-colors", isChecked ? "border-primary bg-primary/5" : "border-border bg-background")}>
                                <input
                                  type="checkbox"
                                  className="mt-2 accent-primary shrink-0"
                                  checked={isChecked}
                                  onChange={() => {
                                    const updated = isChecked
                                      ? allSelected.filter(s => !s.startsWith(option.slice(0, 20)))
                                      : [...allSelected, option];
                                    updateModalState({ selectedRectifications: updated });
                                  }}
                                />
                                <input
                                  type="text"
                                  className="flex-1 text-xs bg-transparent border-none outline-none focus:ring-0 p-0"
                                  defaultValue={displayValue}
                                  onBlur={(e) => {
                                    const newVal = e.target.value.trim();
                                    if (!newVal) return;
                                    const updated = isChecked
                                      ? allSelected.map(s => s.startsWith(option.slice(0, 20)) ? newVal : s)
                                      : [...allSelected.filter(s => !s.startsWith(option.slice(0, 20))), newVal];
                                    updateModalState({ selectedRectifications: updated });
                                  }}
                                />
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {modalState.aiResults.analysis_result.SOR?.length > 0 && (
                    <div>
                      <div className="font-semibold text-primary mb-2 text-xs">SOR</div>
                      <div className="rounded-md border border-border overflow-hidden">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-muted/50 border-b border-border">
                              {!readOnly && <th className="w-8 px-2 py-1.5"></th>}
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Code</th>
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Description</th>
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Category</th>
                              <th className="text-right px-3 py-1.5 font-medium text-muted-foreground">Price</th>
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Unit</th>
                            </tr>
                          </thead>
                          <tbody>
                            {modalState.aiResults.analysis_result.SOR.map((sor: any, idx: number) => {
                              const sorId = sor?.id ?? String(idx);
                              const allSelected = modalState.selectedSOR || [];
                              const isChecked = allSelected.includes(sorId);

                              return (
                                <tr key={sorId}
                                  className={cn("border-b border-border last:border-0 transition-colors", !readOnly && isChecked && "bg-primary/5", !readOnly && "cursor-pointer hover:bg-muted/40")}
                                  onClick={() => {
                                    if (readOnly) return;
                                    const updated = isChecked
                                      ? allSelected.filter(s => s !== sorId)
                                      : [...allSelected, sorId];
                                    updateModalState({ selectedSOR: updated });
                                  }}
                                >
                                  {!readOnly && (
                                    <td className="px-2 py-1.5 text-center">
                                      <input type="checkbox" className="accent-primary" checked={isChecked} onChange={() => { }} />
                                    </td>
                                  )}
                                  <td className="px-3 py-1.5 font-mono text-muted-foreground">{sor?.sor_code}</td>
                                  <td className="px-3 py-1.5">{sor?.short_description}</td>
                                  <td className="px-3 py-1.5 text-muted-foreground capitalize">{sor?.category?.replace(/_/g, " ")}</td>
                                  <td className="px-3 py-1.5 text-right font-medium">£{sor?.price}</td>
                                  <td className="px-3 py-1.5 text-muted-foreground">{sor?.unit}</td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        }}
      />
    </div>
  );
}