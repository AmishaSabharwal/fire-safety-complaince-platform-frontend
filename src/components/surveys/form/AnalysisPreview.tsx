import React from "react";

export interface AnalysisPreviewProps {
  defectImage: File | null;
  aiResults: any;
  selectedRectifications?: string[];
  selectedSOR?: string[];
  showOnlySelected?: boolean;
}

export const AnalysisPreview: React.FC<AnalysisPreviewProps> = ({
  defectImage,
  aiResults,
  selectedRectifications = [],
  selectedSOR = [],
  showOnlySelected = false,
}) => {
  if (!aiResults) return null;

  const analysis =
    aiResults?.analysis_result || aiResults?.data?.analysis_result || aiResults;

  const rectifications: string[] =
    analysis?.Rectification || analysis?.rectification || [];

  const sorList: any[] = Array.isArray(analysis?.SOR) ? analysis.SOR : [];

  const imageUrl =
    aiResults?.image_url ||
    aiResults?.image ||
    (defectImage ? URL.createObjectURL(defectImage) : null);

  // FILTER FOR PREVIEW MODE
  const filteredRectifications = showOnlySelected
    ? rectifications?.filter((r) => selectedRectifications?.includes(r))
    : rectifications;

  const filteredSOR = showOnlySelected
    ? sorList?.filter((s) => selectedSOR?.includes(s?.id ?? String(s)))
    : sorList;

  return (
    <div className="w-full space-y-4">
      {/* IMAGE */}
      {imageUrl && (
        <div className="rounded-xl border overflow-hidden bg-muted/30">
          <img
            src={imageUrl}
            alt="Analysis preview image"
            className="w-full max-h-[300px] object-contain"
          />
        </div>
      )}

      {/* RECTIFICATIONS */}
      {filteredRectifications?.length > 0 && (
        <div className="space-y-2">
          <div className="font-semibold text-xs text-primary">
            Rectifications
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            {filteredRectifications?.map((item: string, idx: number) => (
              <li key={idx} className="text-foreground">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* SOR */}
      {filteredSOR?.length > 0 && (
        <div className="space-y-2">
          <div className="font-semibold text-xs text-primary">SOR</div>
          <div className="rounded-md border overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted/50 border-b border-border">
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">
                    Code
                  </th>
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">
                    Description
                  </th>
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">
                    Category
                  </th>
                  <th className="text-right px-3 py-1.5 font-medium text-muted-foreground">
                    Price
                  </th>
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">
                    Unit
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSOR?.map((sor: any, idx: number) => (
                  <tr
                    key={sor?.id ?? sor?.sor_code ?? idx}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-1.5 font-mono text-muted-foreground">
                      {sor?.sor_code ?? sor?.code ?? String(sor)}
                    </td>
                    <td className="px-3 py-1.5">
                      {sor?.short_description ?? sor?.description ?? ""}
                    </td>
                    <td className="px-3 py-1.5 text-muted-foreground capitalize">
                      {(sor?.category || "").replace(/_/g, " ")}
                    </td>
                    <td className="px-3 py-1.5 text-right font-medium">
                      {sor?.price != null ? `£${sor?.price}` : ""}
                    </td>
                    <td className="px-3 py-1.5 text-muted-foreground">
                      {sor?.unit ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
