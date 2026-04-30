import React, { useState, useEffect } from "react";
import { AnalysisPreview } from "./AnalysisPreview";

export interface ImageAnalyzeProps {
  aiResults: any;
  imageUrl?: string;
  title?: string;
  showHeader?: boolean;
}

export const ImageAnalyze: React.FC<ImageAnalyzeProps> = ({
  aiResults,
  imageUrl,
  title = "AI Analysis Results",
  showHeader = true,
}) => {
  const [state, setState] = useState({
    aiResults: null,
    selectedRectifications: [] as string[],
    selectedSOR: [] as string[],
  });

  useEffect(() => {
    if (!aiResults) return;

    const analysis = aiResults?.analysis_result || aiResults;

    setState({
      aiResults,
      selectedRectifications: [],
      selectedSOR: [],
    });
  }, [aiResults]);

  if (!aiResults) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-sm text-muted-foreground">
          No analysis results available
        </p>
      </div>
    );
  }

  return (
    <AnalysisPreview
      aiResults={state.aiResults}
      selectedRectifications={state.selectedRectifications}
      selectedSOR={state.selectedSOR}
      onChange={({ rectifications, sor }) => {
        setState((prev) => ({
          ...prev,
          selectedRectifications:
            rectifications ?? prev.selectedRectifications,
          selectedSOR: sor ?? prev.selectedSOR,
        }));
      }}
      title={title}
      showHeader={showHeader}
    />
  );
};