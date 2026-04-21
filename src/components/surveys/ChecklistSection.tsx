import { ChecklistItem } from "@/lib/inspectionChecklists";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Check, X, Minus, Info, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Button } from "../ui/button";
import { getDefectAnalysis } from "@/services/surveys";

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
}: ChecklistSectionProps) {
  const checkedCount = items.filter((item) => values[item?.id] && values[item?.id] !== "").length;
  const failCount = items.filter((item) => values[item?.id] === "fail").length;
  const progressPercent = items.length > 0 ? (checkedCount / items.length) * 100 : 0;
  const [images, setImages] = useState<Record<string, File | null>>({});
  const [loadingItems, setLoadingItems] = useState<Record<string, boolean>>({});
  const [aiResults, setAiResults] = useState<Record<string, any>>({});
  const isFromSaved = (itemId: string) => !!aiResultsFromParent?.[itemId] && !aiResults[itemId];
  const localAiResults = aiResults;
  const mergedAiResults = {
    ...aiResultsFromParent,
    ...localAiResults,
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

      const data = await getDefectAnalysis(file, label);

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
                    onClick={() => handleToggle(item?.id, "fail")}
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
                {val === "fail" && (
                  <div className="ml-10">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => {
                        const input = document.createElement("input");
                        input.type = "file";
                        input.accept = "image/*";
                        input.onchange = (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (file) {
                            updateImage(item?.id, file);
                            handleFileUpload(item?.id, file, item?.label);
                          }
                        };
                        input.click();
                      }}
                    >
                      {loadingItems[item?.id] ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                )}
                {loadingItems[item?.id] && (
                  <div className="text-xs mt-1 animate-pulse">
                    Analyzing...
                  </div>
                )}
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
              </div>
              {val === "fail" && mergedAiResults[item?.id]?.analysis_result && (
                <div className="ml-10 mt-2 space-y-3">

                  {/* RECTIFICATION OPTIONS */}
                  {mergedAiResults[item?.id]?.analysis_result?.Rectification?.length > 0 && (
                    <div>
                      <div className="font-semibold text-primary mb-2 text-xs">Rectifications</div>
                      <div className="space-y-1.5">
                        {isFromSaved(item?.id) ? (
                          // READ-ONLY: from saved API results
                          <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                            {mergedAiResults[item?.id]?.analysis_result?.Rectification?.map((option: string, idx: number) => (
                              <li
                                key={`${item?.id}__rect__${idx}`}
                                className="rounded-sm"
                              >
                                {option}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          // EDITABLE: fresh AI analysis
                          <>
                            {mergedAiResults[item?.id]?.analysis_result?.Rectification?.map((option: string, idx: number) => {
                              const allSelected: string[] = editableRectification[item?.id]
                                ? editableRectification[item?.id].split("\n").filter(Boolean)
                                : [];
                              const isChecked = allSelected.some((s) => s.startsWith(option.slice(0, 20)));
                              const storedVersion = allSelected.find((s) => s.startsWith(option.slice(0, 20)));
                              const displayValue = storedVersion ?? option;

                              return (
                                <div
                                  key={`${item?.id}__rect__${idx}`}
                                  className={cn(
                                    "flex items-start gap-2 rounded-md border px-3 py-2 transition-colors",
                                    isChecked ? "border-primary bg-primary/5" : "border-border bg-background"
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    className="mt-2 accent-primary shrink-0"
                                    checked={isChecked}
                                    onChange={() => {
                                      const updated = isChecked
                                        ? allSelected.filter((s) => !s.startsWith(option.slice(0, 20)))
                                        : [...allSelected, option];
                                      setEditableRectification((prev) => ({
                                        ...prev,
                                        [item?.id]: updated.join("\n"),
                                      }));
                                    }}
                                  />
                                  <input
                                    type="text"
                                    className="flex-1 text-xs bg-transparent border-none outline-none focus:ring-0 p-0"
                                    defaultValue={displayValue}
                                    onBlur={(e) => {
                                      const newVal = e.target.value.trim();
                                      if (!newVal) return;
                                      // Update whether checked or not so edit is always captured
                                      const updated = isChecked
                                        ? allSelected.map((s) => s.startsWith(option.slice(0, 20)) ? newVal : s)
                                        : [...allSelected.filter((s) => !s.startsWith(option.slice(0, 20))), newVal];
                                      setEditableRectification((prev) => ({
                                        ...prev,
                                        [item?.id]: updated.join("\n"),
                                      }));
                                    }}
                                  />
                                </div>
                              );
                            })}
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SOR */}
                  {mergedAiResults[item?.id]?.analysis_result?.SOR?.length > 0 && (
                    <div>
                      <div className="font-semibold text-primary mb-2 text-xs">SOR</div>
                      <div className="rounded-md border border-border overflow-hidden">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-muted/50 border-b border-border">
                              {!isFromSaved(item?.id) && <th className="w-8 px-2 py-1.5"></th>}
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Code</th>
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Description</th>
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Category</th>
                              <th className="text-right px-3 py-1.5 font-medium text-muted-foreground">Price</th>
                              <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Unit</th>
                            </tr>
                          </thead>
                          <tbody>
                            {mergedAiResults[item?.id]?.analysis_result?.SOR?.map((sor: any, idx: number) => {
                              const sorId = sor?.id ?? String(idx);
                              const allSelected: string[] = editableSOR[item?.id]
                                ? editableSOR[item?.id].split("\n").filter(Boolean)
                                : [];
                              const isChecked = allSelected.includes(sorId);

                              return (
                                <tr
                                  key={sorId}
                                  className={cn(
                                    "border-b border-border last:border-0 transition-colors",
                                    !isFromSaved(item?.id) && isChecked && "bg-primary/5",
                                    !isFromSaved(item?.id) && "cursor-pointer hover:bg-muted/40"
                                  )}
                                  onClick={() => {
                                    if (isFromSaved(item?.id)) return;
                                    const updated = isChecked
                                      ? allSelected.filter((s) => s !== sorId)
                                      : [...allSelected, sorId];
                                    setEditableSOR((prev) => ({
                                      ...prev,
                                      [item?.id]: updated.join("\n"),
                                    }));
                                  }}
                                >
                                  {!isFromSaved(item?.id) && (
                                    <td className="px-2 py-1.5 text-center">
                                      <input
                                        type="checkbox"
                                        className="accent-primary"
                                        checked={isChecked}
                                        onChange={() => { }}  // handled by row onClick
                                      />
                                    </td>
                                  )}
                                  <td className="px-3 py-1.5 font-mono text-muted-foreground">{sor?.sor_code}</td>
                                  <td className="px-3 py-1.5">{sor?.short_description}</td>
                                  <td className="px-3 py-1.5 text-muted-foreground capitalize">{sor?.category?.replace(/_/g, " ")}</td>
                                  <td className="px-3 py-1.5 text-right font-medium">£{sor?.price}</td>
                                  <td className="px-3 py-1.5 text-muted-foreground">{sor?.unit}</td>
                                </tr>
                              );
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
        })}
      </div>

    </div>
  );
}
