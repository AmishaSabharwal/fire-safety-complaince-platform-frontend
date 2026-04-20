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
                  {mergedAiResults[item?.id].analysis_result?.Rectification?.length > 0 && (
                    <div>
                      <div className="font-semibold text-primary mb-2">
                        Rectification Options
                      </div>
                      <textarea
                        className="w-full min-h-[100px] text-xs border rounded-md p-2 bg-background"
                        value={
                          editableRectification[item?.id] ??
                          mergedAiResults[item?.id]?.analysis_result?.Rectification?.join("\n")
                        }
                        onChange={(e) =>
                          setEditableRectification((prev) => ({
                            ...prev,
                            [item?.id]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  )}

                  {/* SOR */}
                  {mergedAiResults[item?.id]?.analysis_result?.SOR?.length > 0 && (
                    <div>
                      <div className="font-semibold text-primary mb-1">
                        SORs
                      </div>

                      <textarea
                        className="w-full min-h-[80px] text-xs border rounded-md p-2 bg-background"
                        value={
                          editableSOR[item?.id] ??
                          mergedAiResults[item?.id]?.analysis_result?.SOR.join("\n")
                        }
                        onChange={(e) =>
                          setEditableSOR((prev) => ({
                            ...prev,
                            [item?.id]: e.target.value,
                          }))
                        }
                      />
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
