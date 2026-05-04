import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Check, X, Pencil } from "lucide-react";

export interface AnalysisPreviewProps {
  aiResults: any;
  selectedRectifications?: string[];
  selectedSOR?: string[];
  onChange?: (updates: { rectifications?: string[]; sor?: string[] }) => void;
  onAddSOR?: (sor: SORItem) => void;
  onAddRectification?: (text: string) => void;
  onResultsChange?: (updated: { rectifications: string[]; sorList: SORItem[] }) => void;
  readOnly?: boolean;
}

interface SORItem {
  id: string;
  sor_code: string;
  short_description: string;
  category: string;
  price: string | number;
  unit: string;
}

interface PendingRect {
  uid: string;
  text: string;
}

const EMPTY_SOR: Omit<SORItem, "id"> = {
  sor_code: "",
  short_description: "",
  category: "",
  price: "",
  unit: "",
};

const categoryOptions = [
  { value: "access_panel", label: "Access Panels" },
  { value: "access_tower", label: "Access Tower" },
  { value: "air_transfer_grilles", label: "Air Transfer Grilles" },
  { value: "associated_works", label: "Associated Works" },
  { value: "decoration", label: "Decoration" },
];

const unitOptions = [
  { value: "no", label: "No" },
  { value: "week", label: "Week" },
  { value: "sqm", label: "SqM" },
  { value: "lm", label: "LM" },
  { value: "unit", label: "Unit" },
  { value: "it", label: "IT" },
  { value: "pr", label: "PR" },
  { value: "sm", label: "SM" },
];

export const AnalysisResponse: React.FC<AnalysisPreviewProps> = ({
  aiResults,
  selectedRectifications = [],
  selectedSOR = [],
  onChange,
  onAddSOR,
  onAddRectification,
  onResultsChange,
  readOnly = false,
}) => {
  const analysis =
    aiResults?.analysis_result ||
    aiResults?.data?.analysis_result ||
    aiResults;

  const [rectifications, setRectifications] = useState<string[]>(
    analysis?.Rectification || analysis?.rectification || []
  );
  const [sorList, setSorList] = useState<SORItem[]>(
    Array.isArray(analysis?.SOR) ? analysis.SOR : []
  );

  // Which rectification index is actively being edited
  const [editingRectIdx, setEditingRectIdx] = useState<number | null>(null);
  // Draft value while editing a rectification
  const [editingRectVal, setEditingRectVal] = useState("");

  // Which SOR id is being edited
  const [editingSORId, setEditingSORId] = useState<string | null>(null);
  // Draft SOR while editing
  const [editingSORVal, setEditingSORVal] = useState<Omit<SORItem, "id">>(EMPTY_SOR);

  // Multiple pending rect inputs
  const [pendingRects, setPendingRects] = useState<PendingRect[]>([]);

  const [showAddSOR, setShowAddSOR] = useState(false);
  const [newSOR, setNewSOR] = useState<Omit<SORItem, "id">>(EMPTY_SOR);
  const [sorError, setSorError] = useState("");

  useEffect(() => {
    const a =
      aiResults?.analysis_result ||
      aiResults?.data?.analysis_result ||
      aiResults;
    setRectifications(a?.Rectification || a?.rectification || []);
    setSorList(Array.isArray(a?.SOR) ? a.SOR : []);
  }, [aiResults]);

  if (!aiResults) return null;

  const imageUrl = aiResults.image_url || aiResults.image;

  // ── Rectification edit handlers ────────────────────────────────────────────

  const startEditRect = (idx: number) => {
    setEditingRectIdx(idx);
    setEditingRectVal(rectifications[idx]);
  };

  const cancelEditRect = () => {
    setEditingRectIdx(null);
    setEditingRectVal("");
  };

  const confirmEditRect = (idx: number) => {
    const oldVal = rectifications[idx];
    const newVal = editingRectVal.trim();
    const updatedRects = rectifications?.map((r, i) => (i === idx ? newVal : r));
    setRectifications(updatedRects);

    // Update selectedRectifications to reflect the renamed value
    const updatedSelected = selectedRectifications?.map((s) =>
      s === oldVal ? newVal : s
    );
    onChange?.({ rectifications: updatedSelected });
    onResultsChange?.({ rectifications: updatedRects, sorList });

    setEditingRectIdx(null);
    setEditingRectVal("");
  };

  // ── Pending rect handlers ──────────────────────────────────────────────────

  const addPendingRect = () => {
    setPendingRects((prev) => [
      ...prev,
      { uid: `rect-${Date.now()}-${Math.random()}`, text: "" },
    ]);
  };

  const updatePendingRect = (uid: string, text: string) => {
    setPendingRects((prev) =>
      prev.map((p) => (p.uid === uid ? { ...p, text } : p))
    );
  };

  const cancelPendingRect = (uid: string) => {
    setPendingRects((prev) => prev.filter((p) => p.uid !== uid));
  };

  const confirmPendingRect = (uid: string) => {
    const pending = pendingRects.find((p) => p.uid === uid);
    if (!pending) return;

    const text = pending?.text.trim();
    const updatedRects = [...rectifications, text];
    setRectifications(updatedRects);

    const updatedSelected = [...selectedRectifications, text];
    onChange?.({ rectifications: updatedSelected });

    if (onAddRectification) onAddRectification(text);
    onResultsChange?.({ rectifications: updatedRects, sorList });

    setPendingRects((prev) => prev.filter((p) => p.uid !== uid));
  };

  // ── Add SOR handler ─────────────────────────────────────────────────────────
  const handleAddSOR = () => {
    if (!newSOR?.sor_code?.trim()) { setSorError("SOR Code is required"); return; }
    if (!newSOR?.short_description?.trim()) { setSorError("Description is required"); return; }
    if (!newSOR?.category?.trim()) { setSorError("Select category"); return; }
    if (!newSOR?.price) { setSorError("Enter price"); return; }
    if (!newSOR?.unit?.trim()) { setSorError("Select units"); return; }
    setSorError("");

    const created: SORItem = {
      ...newSOR,
      id: `custom-${Date.now()}`,
      price: newSOR?.price === "" ? 0 : newSOR?.price,
    };

    const updated = [...sorList, created];
    setSorList(updated);

    if (onAddSOR) onAddSOR(created);
    onChange?.({ sor: [...selectedSOR, created.id] });
    onResultsChange?.({ rectifications, sorList: updated });

    setNewSOR(EMPTY_SOR);
    setShowAddSOR(false);
  };

  return (
    <div className="w-full space-y-4">
      {imageUrl && (
        <div className="rounded-xl border overflow-hidden bg-muted/30">
          <img src={imageUrl} className="w-full max-h-[300px] object-contain" alt="analysis" />
        </div>
      )}

      {/* ── RECTIFICATIONS ─────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <div className="font-semibold text-xs text-primary">Rectifications</div>

        {rectifications?.map((option: string, idx: number) => {
          const isChecked = selectedRectifications?.some((s) =>
            s.startsWith(option.slice(0, 20))
          );
          const storedVersion = selectedRectifications?.find((s) =>
            s.startsWith(option.slice(0, 20))
          );
          const displayValue = storedVersion ?? option;
          const isEditing = editingRectIdx === idx;

          return (
            <div
              key={idx}
              className={cn(
                "flex items-start gap-2 rounded-md border px-3 py-2",
                isChecked ? "border-primary bg-primary/5" : "border-border"
              )}
            >
              {/* Checkbox */}
              {!readOnly && (
                <input
                  type="checkbox"
                  className="mt-2 shrink-0"
                  checked={isChecked}
                  disabled={isEditing}
                  onChange={() => {
                    if (!onChange) return;
                    const updated = isChecked
                      ? selectedRectifications?.filter(
                        (s) => !s.startsWith(option.slice(0, 20))
                      )
                      : [...selectedRectifications, option];
                    onChange({ rectifications: updated });
                  }}
                />
              )}

              {/* Text / edit input */}
              <div className="flex-1 min-w-0">
                {isEditing ? (
                  <textarea
                    autoFocus
                    rows={2}
                    value={editingRectVal}
                    onChange={(e) => setEditingRectVal(e.target.value)}
                    className="w-full text-xs bg-transparent outline-none resize-none border-b border-primary"
                  />
                ) : (
                  <span className="text-xs break-words">{displayValue}</span>
                )}
              </div>

              {/* Action buttons */}
              {!readOnly && (
                <div className="flex items-center gap-1 shrink-0 mt-0.5">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={cancelEditRect}
                        className="p-1 rounded border border-border hover:bg-muted"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmEditRect(idx)}
                        className="p-1 rounded bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditRect(idx)}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Pending inputs */}
        {!readOnly &&
          pendingRects.map((pending) => (
            <div
              key={pending?.uid}
              className="rounded-md border border-dashed border-primary/50 bg-primary/5 px-3 py-2 space-y-2"
            >
              <textarea
                autoFocus
                rows={2}
                placeholder="Enter rectification text…"
                value={pending?.text}
                onChange={(e) => updatePendingRect(pending?.uid, e.target.value)}
                className="w-full text-xs bg-transparent outline-none resize-none placeholder:text-muted-foreground"
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => cancelPendingRect(pending?.uid)}
                  className="p-1 rounded border border-border hover:bg-muted"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => confirmPendingRect(pending?.uid)}
                  className="p-1 rounded bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

        {/* + Add rectification */}
        {!readOnly && (
          <button
            type="button"
            onClick={addPendingRect}
            className="w-full text-xs border border-dashed border-border rounded-md py-2 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            + Add rectification
          </button>
        )}
      </div>
    </div>
  );
};