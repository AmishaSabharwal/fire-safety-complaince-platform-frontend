import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { getAssetTypeIcon, getAssetTypeLabel } from "@/lib/assetTypes";

type SurveyAssetStatus = "not_started" | "draft" | "completed";

interface FloorPlanAsset {
  id: string;
  asset_reference: string;
  asset_type: string;
  floor_plan_x?: number | null;
  floor_plan_y?: number | null;
  // Some APIs use `position_x/position_y` for floor-plan coordinates.
  position_x?: number | null;
  position_y?: number | null;
}

interface SurveyFloorPlanViewerProps<TAsset extends FloorPlanAsset> {
  imageUrl: string;
  assets: TAsset[];
  onAssetClick: (assetId: string) => void;
  getAssetStatus: (asset: TAsset) => SurveyAssetStatus;
  selectedAssetId?: string | null;
  fill?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

const statusColors: Record<SurveyAssetStatus, string> = {
  not_started: "bg-muted border-muted-foreground/50",
  draft: "bg-blue-500 border-blue-600",
  completed: "bg-green-500 border-green-600",
};

const statusTextColors: Record<SurveyAssetStatus, string> = {
  not_started: "text-muted-foreground",
  draft: "text-white",
  completed: "text-white",
};

type Offset = { x: number; y: number };
type DragState = {
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};
type PinchState = { startDistance: number; startZoom: number };

const clampZoom = (value: number) =>
  Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

const getTouchDistance = (touches: TouchList | React.TouchList) => {
  if (touches.length < 2) return 0;
  const [first, second] = [touches[0], touches[1]];
  return Math.hypot(
    second.clientX - first.clientX,
    second.clientY - first.clientY,
  );
};

const clampOffset = (
  offset: Offset,
  zoom: number,
  dimensions: { width: number; height: number },
) => {
  if (zoom <= 1 || dimensions.width === 0 || dimensions.height === 0) {
    return { x: 0, y: 0 };
  }

  const maxX = ((zoom - 1) * dimensions.width) / 2;
  const maxY = ((zoom - 1) * dimensions.height) / 2;

  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
};

export function SurveyFloorPlanViewer<TAsset extends FloorPlanAsset>({
  imageUrl,
  assets,
  onAssetClick,
  getAssetStatus,
  selectedAssetId,
  fill = false,
}: SurveyFloorPlanViewerProps<TAsset>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const pinchStateRef = useRef<PinchState | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
    setImageLoaded(false);
    setNaturalSize({ width: 0, height: 0 });
  }, [imageUrl]);

  useEffect(() => {
    if (!containerRef.current) return;

    const element = containerRef.current;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextDimensions = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      };
      setDimensions(nextDimensions);
      setOffset((current) => clampOffset(current, zoom, nextDimensions));
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [zoom]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (event: MouseEvent) => {
      const state = dragStateRef.current;
      if (!state) return;

      setOffset(
        clampOffset(
          {
            x: state.originX + (event.clientX - state.startX),
            y: state.originY + (event.clientY - state.startY),
          },
          zoom,
          dimensions,
        ),
      );
    };

    const handleMouseUp = () => {
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dimensions, isDragging, zoom]);

  const positionedAssets = useMemo(
    () =>
      assets.filter((asset) => {
        const x = asset.floor_plan_x ?? asset.position_x;
        const y = asset.floor_plan_y ?? asset.position_y;
        return x != null && y != null;
      }),
    [assets],
  );

  const containFrame = useMemo(() => {
    const containerWidth = dimensions.width;
    const containerHeight = dimensions.height;
    const imageWidth = naturalSize.width;
    const imageHeight = naturalSize.height;

    if (
      containerWidth === 0 ||
      containerHeight === 0 ||
      imageWidth === 0 ||
      imageHeight === 0
    ) {
      return {
        left: 0,
        top: 0,
        width: containerWidth,
        height: containerHeight,
      };
    }

    const containerRatio = containerWidth / containerHeight;
    const imageRatio = imageWidth / imageHeight;

    if (imageRatio > containerRatio) {
      const width = containerWidth;
      const height = width / imageRatio;
      return { left: 0, top: (containerHeight - height) / 2, width, height };
    }

    const height = containerHeight;
    const width = height * imageRatio;
    return { left: (containerWidth - width) / 2, top: 0, width, height };
  }, [
    dimensions.height,
    dimensions.width,
    naturalSize.height,
    naturalSize.width,
  ]);

  const assetMarkerSizeClass =
    "h-5 w-5 sm:h-6 sm:w-6 lg:h-8 lg:w-8 [&_svg]:h-2.5 [&_svg]:w-2.5 sm:[&_svg]:h-3 sm:[&_svg]:w-3 lg:[&_svg]:h-4 lg:[&_svg]:w-4";

  const applyZoom = useCallback(
    (nextZoom: number) => {
      const clampedZoom = clampZoom(nextZoom);
      setZoom(clampedZoom);
      setOffset((current) => clampOffset(current, clampedZoom, dimensions));
    },
    [dimensions],
  );

  const applyZoomAtPoint = useCallback(
    (nextZoom: number, point: { x: number; y: number }) => {
      const clampedZoom = clampZoom(nextZoom);
      if (clampedZoom === zoom) return;

      const center = { x: dimensions.width / 2, y: dimensions.height / 2 };
      const ratio = clampedZoom / zoom;

      setZoom(clampedZoom);
      setOffset((current) => {
        const nextOffset = {
          x: ratio * current.x + (1 - ratio) * (point.x - center.x),
          y: ratio * current.y + (1 - ratio) * (point.y - center.y),
        };
        return clampOffset(nextOffset, clampedZoom, dimensions);
      });
    },
    [dimensions, zoom],
  );

  const isMarkerTarget = (target: EventTarget | null) => {
    return (
      target instanceof HTMLElement &&
      !!target.closest("[data-asset-marker='true']")
    );
  };

  const startDragging = (clientX: number, clientY: number) => {
    if (zoom <= 1) return;

    dragStateRef.current = {
      startX: clientX,
      startY: clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setIsDragging(true);
  };

  const stopDragging = () => {
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isMarkerTarget(event.target)) return;
    startDragging(event.clientX, event.clientY);
  };

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const handleWheelRaw = (e: WheelEvent) => {
      e.preventDefault();
      applyZoom(zoom + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP));
    };

    const handleTouchMoveRaw = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStateRef.current) {
        e.preventDefault();
        const distance = getTouchDistance(e.touches);
        if (distance === 0) return;

        const startDistance = pinchStateRef.current.startDistance || 1;
        if (startDistance === 0) return;
        const nextZoom =
          pinchStateRef.current.startZoom * (distance / startDistance);
        applyZoom(nextZoom);
        return;
      }

      if (e.touches.length !== 1 || !dragStateRef.current) return;

      e.preventDefault();
      const touch = e.touches[0];
      const state = dragStateRef.current;
      setOffset(
        clampOffset(
          {
            x: state.originX + (touch.clientX - state.startX),
            y: state.originY + (touch.clientY - state.startY),
          },
          zoom,
          dimensions,
        ),
      );
    };

    element.addEventListener("wheel", handleWheelRaw, { passive: false });
    element.addEventListener("touchmove", handleTouchMoveRaw, {
      passive: false,
    });

    return () => {
      element.removeEventListener("wheel", handleWheelRaw);
      element.removeEventListener("touchmove", handleTouchMoveRaw);
    };
  }, [zoom, dimensions, applyZoom]);

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    if (dimensions.width === 0 || dimensions.height === 0) return;

    event.preventDefault();

    const rect = containerRef.current.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };

    const direction = event.deltaY < 0 ? 1 : -1;
    const nextZoom = zoom + direction * ZOOM_STEP;
    applyZoomAtPoint(nextZoom, point);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      event.preventDefault();
      pinchStateRef.current = {
        startDistance: getTouchDistance(event.touches),
        startZoom: zoom,
      };
      stopDragging();
      return;
    }

    if (event.touches.length === 1 && !isMarkerTarget(event.target)) {
      const touch = event.touches[0];
      startDragging(touch.clientX, touch.clientY);
    }
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2 && pinchStateRef.current) {
      event.preventDefault();
      const distance = getTouchDistance(event.touches);
      const start = pinchStateRef.current.startDistance || 1;
      const ratio = start > 0 ? distance / start : 1;
      applyZoom(pinchStateRef.current.startZoom * ratio);
      return;
    }

    if (event.touches.length !== 1 || !dragStateRef.current) return;

    event.preventDefault();
    const touch = event.touches[0];
    const state = dragStateRef.current;
    setOffset(
      clampOffset(
        {
          x: state.originX + (touch.clientX - state.startX),
          y: state.originY + (touch.clientY - state.startY),
        },
        zoom,
        dimensions,
      ),
    );
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) {
      pinchStateRef.current = null;
    }
    if (event.touches.length === 0) {
      stopDragging();
    }
  };

  return (
    <TooltipProvider>
      <div className={fill ? "h-full" : "space-y-3"}>
        <div
          ref={containerRef}
          className={cn(
            fill
              ? "relative h-full w-full overflow-hidden rounded-lg bg-muted min-h-0 aspect-auto"
              : "relative w-full overflow-hidden rounded-lg bg-muted min-h-[240px] aspect-[4/3] sm:min-h-[320px] lg:min-h-[420px] lg:aspect-[16/9]",
            zoom > 1
              ? isDragging
                ? "cursor-grabbing"
                : "cursor-grab"
              : "cursor-default",
          )}
          style={{ touchAction: "none" }}
          onMouseDown={handleMouseDown}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              transformOrigin: "center center",
              transition: isDragging ? "none" : "transform 150ms ease-out",
            }}
          >
            <img
              src={imageUrl}
              alt="Floor plan"
              ref={imageRef}
              className="h-full w-full object-contain"
              draggable={false}
              onLoad={() => {
                const img = imageRef.current;
                if (img?.naturalWidth && img?.naturalHeight) {
                  setNaturalSize({
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                  });
                }
                setImageLoaded(true);
              }}
            />

            {imageLoaded &&
              positionedAssets.map((asset) => {
                const status = getAssetStatus(asset);
                const isSelected = asset.id === selectedAssetId;
                const xCoord = asset.floor_plan_x ?? asset.position_x ?? 0;
                const yCoord = asset.floor_plan_y ?? asset.position_y ?? 0;
                const x =
                  containFrame.left + (xCoord / 100) * containFrame.width;
                const y =
                  containFrame.top + (yCoord / 100) * containFrame.height;
                const Icon = getAssetTypeIcon(asset.asset_type);

                return (
                  <Tooltip key={asset.id}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        data-asset-marker="true"
                        onClick={() => onAssetClick(asset.id)}
                        className={cn(
                          "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 flex items-center justify-center transition-all duration-200 hover:scale-110",
                          assetMarkerSizeClass,
                          statusColors[status],
                          statusTextColors[status],
                          isSelected
                            ? "ring-2 ring-primary ring-offset-2 scale-110"
                            : "",
                        )}
                        style={{ left: x, top: y }}
                      >
                        <Icon />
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
          </div>

          {assets.length > positionedAssets.length && (
            <div className="absolute bottom-2 left-2 right-2 rounded bg-background/90 px-3 py-2 text-xs text-muted-foreground backdrop-blur">
              {assets.length - positionedAssets.length} asset(s) not placed on
              floor plan
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
