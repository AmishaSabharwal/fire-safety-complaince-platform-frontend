import React from "react";
import { cn } from "@/lib/utils";

export interface AnalysisPreviewProps {
  aiResults: any;
  selectedRectifications?: string[];
  selectedSOR?: string[];
  onChange?: (updates: {
    rectifications?: string[];
    sor?: string[];
  }) => void;
  readOnly?: boolean;
  title?: string;
  showHeader?: boolean;
}

export const AnalysisPreview: React.FC<AnalysisPreviewProps> = ({
  aiResults,
  selectedRectifications = [],
  selectedSOR = [],
  onChange,
  readOnly = false,
  title = "Analysis Results",
  showHeader = true,
}) => {
  if (!aiResults) return null;

  const analysis = aiResults?.analysis_result || aiResults;

  const rectifications: string[] = Array.isArray(analysis?.Rectification)
    ? analysis.Rectification
    : [];

  const sorList: any[] = Array.isArray(analysis?.SOR)
    ? analysis.SOR
    : [];

  const imageUrl = aiResults.image_url || aiResults.image;

  return (
    <div className="w-full space-y-4">
      {showHeader && (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
          <div className="text-sm font-semibold">{title}</div>
          <p className="text-xs text-muted-foreground mt-2">
            AI defect analysis preview
          </p>
        </div>
      )}

      {imageUrl && (
        <div className="rounded-xl border overflow-hidden bg-muted/30">
          <img src={imageUrl} className="w-full max-h-[300px] object-contain" />
        </div>
      )}

      {/* RECTIFICATIONS */}
      {rectifications.length > 0 && (
        <div className="space-y-2">
          <div className="font-semibold text-xs text-primary">
            Rectifications
          </div>

          {rectifications.map((option: string, idx: number) => {
            const isChecked = selectedRectifications.some((s) =>
              s.startsWith(option.slice(0, 20))
            );

            const storedVersion = selectedRectifications.find((s) =>
              s.startsWith(option.slice(0, 20))
            );

            const displayValue = storedVersion ?? option;

            return (
              <div
                key={idx}
                className={cn(
                  "flex items-start gap-2 rounded-md border px-3 py-2",
                  isChecked
                    ? "border-primary bg-primary/5"
                    : "border-border"
                )}
              >
                {!readOnly && (
                  <input
                    type="checkbox"
                    className="mt-2"
                    checked={isChecked}
                    onChange={() => {
                      if (!onChange) return;

                      const updated = isChecked
                        ? selectedRectifications.filter(
                            (s) => !s.startsWith(option.slice(0, 20))
                          )
                        : [...selectedRectifications, option];

                      onChange({ rectifications: updated });
                    }}
                  />
                )}

                {readOnly ? (
                  <span className="text-xs">{displayValue}</span>
                ) : (
                  <input
                    type="text"
                    className="flex-1 text-xs bg-transparent outline-none"
                    defaultValue={displayValue}
                    onBlur={(e) => {
                      if (!onChange) return;

                      const newVal = e.target.value.trim();
                      if (!newVal) return;

                      const updated = isChecked
                        ? selectedRectifications.map((s) =>
                            s.startsWith(option.slice(0, 20)) ? newVal : s
                          )
                        : [
                            ...selectedRectifications.filter(
                              (s) =>
                                !s.startsWith(option.slice(0, 20))
                            ),
                            newVal,
                          ];

                      onChange({ rectifications: updated });
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SOR */}
      {sorList.length > 0 && (
        <div className="space-y-2">
          <div className="font-semibold text-xs text-primary">SOR</div>

          <div className="rounded-md border overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted/50 border-b">
                  {!readOnly && <th className="w-8"></th>}
                  <th className="text-left px-2 py-1">Code</th>
                  <th className="text-left px-2 py-1">Description</th>
                  <th className="text-left px-2 py-1">Category</th>
                  <th className="text-right px-2 py-1">Price</th>
                  <th className="text-left px-2 py-1">Unit</th>
                </tr>
              </thead>
              <tbody>
                {sorList.map((sor: any, idx: number) => {
                  const id = sor?.id ?? String(idx);
                  const selected = selectedSOR.includes(id);

                  return (
                    <tr
                      key={id}
                      className="border-b last:border-0 cursor-pointer hover:bg-muted/40"
                      onClick={() => {
                        if (readOnly || !onChange) return;

                        const updated = selected
                          ? selectedSOR.filter((s) => s !== id)
                          : [...selectedSOR, id];

                        onChange({ sor: updated });
                      }}
                    >
                      {!readOnly && (
                        <td className="px-2">
                          <input type="checkbox" checked={selected} readOnly />
                        </td>
                      )}
                      <td className="px-2">{sor?.sor_code}</td>
                      <td className="px-2">
                        {sor?.short_description}
                      </td>
                      <td className="px-2 capitalize">
                        {sor?.category?.replace(/_/g, " ")}
                      </td>
                      <td className="px-2 text-right">
                        £{sor?.price}
                      </td>
                      <td className="px-2">{sor?.unit}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};