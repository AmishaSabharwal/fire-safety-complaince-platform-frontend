import { useState, useRef, useEffect, useMemo } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getAssetTypeIcon, getAssetTypeLabel } from "@/lib/assetTypes";

interface SurveyFloorPlanViewerProps {
  imageUrl: string;
  assets: any[];
  onAssetClick: (assetId: string) => void;
  getAssetStatus: (asset: any) => "not_started" | "in_progress" | "completed";
  selectedAssetId?: string | null;
}

const statusColors = {
  not_started: "bg-muted border-muted-foreground/50",
  in_progress: "bg-blue-500 border-blue-600",
  completed: "bg-green-500 border-green-600",
};

const statusTextColors = {
  not_started: "text-muted-foreground",
  in_progress: "text-white",
  completed: "text-white",
};

export function SurveyFloorPlanViewer({
  imageUrl,
  assets,
  onAssetClick,
  getAssetStatus,
  selectedAssetId,
}: SurveyFloorPlanViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  const positionedAssets = useMemo(
    () => assets.filter((a) => a.floor_plan_x !== null && a.floor_plan_y !== null),
    [assets]
  );

  return (
    <TooltipProvider>
      <div
        ref={containerRef}
        className="relative w-full bg-muted rounded-lg overflow-hidden"
        style={{ minHeight: "400px", aspectRatio: "16/9" }}
      >
        <img
          src={imageUrl}
          alt="Floor plan"
          className="w-full h-full object-contain"
          onLoad={() => setImageLoaded(true)}
        />

        {imageLoaded &&
          positionedAssets.map((asset) => {
            const status = getAssetStatus(asset);
            const isSelected = asset.id === selectedAssetId;
            const x = (asset.floor_plan_x! / 100) * dimensions.width;
            const y = (asset.floor_plan_y! / 100) * dimensions.height;
            const Icon = getAssetTypeIcon(asset.asset_type);

            return (
              <Tooltip key={asset.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => onAssetClick(asset.id)}
                    className={`absolute transform -translate-x-1/2 -translate-y-1/2 
                      w-8 h-8 rounded-full border-2 flex items-center justify-center
                      transition-all duration-200 hover:scale-110 cursor-pointer
                      ${statusColors[status]} ${statusTextColors[status]}
                      ${isSelected ? "ring-2 ring-primary ring-offset-2 scale-125" : ""}
                    `}
                    style={{ left: x, top: y }}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-sm">
                    <p className="font-medium">{asset.asset_reference}</p>
                    <p className="text-muted-foreground">
                      {getAssetTypeLabel(asset.asset_type)}
                    </p>
                    <p className="text-muted-foreground capitalize">
                      {status.replace("_", " ")}
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}

        {assets.length > positionedAssets.length && (
          <div className="absolute bottom-2 left-2 right-2 bg-background/90 rounded px-3 py-2 text-xs text-muted-foreground">
            {assets.length - positionedAssets.length} asset(s) not placed on floor plan
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
