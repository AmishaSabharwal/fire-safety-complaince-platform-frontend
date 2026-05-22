import { useState, useRef, useEffect, useCallback } from "react";
import { AssetMarker } from "./AssetMarker";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, Maximize } from "lucide-react";

interface FloorPlanViewerProps {
  imageUrl: string;
  assets: any[];
  onFloorPlanClick: (x: number, y: number) => void;
  onAssetDrag: (assetId: string, x: number, y: number) => void;
  isPlacingAsset: boolean;
  selectedAssetId?: string | null;
  onAssetSelect?: (assetId: string) => void;
}

export const FloorPlanViewer = ({
  imageUrl,
  assets,
  onFloorPlanClick,
  onAssetDrag,
  isPlacingAsset,
  selectedAssetId,
  onAssetSelect,
}: FloorPlanViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Zoom & Pan state
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });
  const translateStart = useRef({ x: 0, y: 0 });
  const activePanPointerId = useRef<number | null>(null);
  const hasPanned = useRef(false);
  const activePlacePointerId = useRef<number | null>(null);

  const MIN_SCALE = 0.5;
  const MAX_SCALE = 4;
  const ZOOM_STEP = 0.3;

  const handleZoomIn = () =>
    setScale((s) => Math.min(MAX_SCALE, s + ZOOM_STEP));
  const handleZoomOut = () =>
    setScale((s) => Math.max(MIN_SCALE, s - ZOOM_STEP));
  const handleFitToScreen = () => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  // Mouse wheel zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (isPlacingAsset) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setScale((s) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, s + delta)));
    },
    [isPlacingAsset],
  );

  // Pan handlers
  const handlePanStart = useCallback(
    (e: React.PointerEvent) => {
      if (isPlacingAsset) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      // Only start pan if not interacting with a marker
      const target = e.target as HTMLElement;
      if (target.closest("[data-asset-marker]")) return;

      activePanPointerId.current = e.pointerId;
      setIsPanning(true);
      hasPanned.current = false;
      panStart.current = { x: e.clientX, y: e.clientY };
      translateStart.current = { ...translate };

      // Capture the pointer so we keep receiving events even if the finger leaves the element
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [isPlacingAsset, translate],
  );

  useEffect(() => {
    if (!isPanning) return;

    const handleMove = (e: PointerEvent) => {
      if (
        activePanPointerId.current !== null &&
        e.pointerId !== activePanPointerId.current
      )
        return;
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasPanned.current = true;
      setTranslate({
        x: translateStart.current.x + dx,
        y: translateStart.current.y + dy,
      });
    };

    const handleUp = (e: PointerEvent) => {
      if (
        activePanPointerId.current !== null &&
        e.pointerId !== activePanPointerId.current
      )
        return;
      activePanPointerId.current = null;
      setIsPanning(false);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [isPanning]);

  // Reset pan flag when entering placement mode so taps don't get ignored after a previous pan.
  useEffect(() => {
    if (isPlacingAsset) {
      hasPanned.current = false;
      activePlacePointerId.current = null;
    }
  }, [isPlacingAsset]);

  const placeAtClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x =
        ((clientX - rect.left - translate?.x) / (rect.width * scale)) * 100;
      const y =
        ((clientY - rect.top - translate?.y) / (rect.height * scale)) * 100;
      onFloorPlanClick(x, y);
    },
    [onFloorPlanClick, scale, translate],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isPlacingAsset) {
        // Track this pointer for placement; don't pan.
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const target = e.target as HTMLElement;
        if (target.closest("[data-asset-marker]")) return;
        activePlacePointerId.current = e.pointerId;
        return;
      }
      handlePanStart(e);
    },
    [handlePanStart, isPlacingAsset],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isPlacingAsset || activePlacePointerId.current === null) return;
      if (e.pointerId !== activePlacePointerId.current) return;
      activePlacePointerId.current = null;
      // If we recently panned, ignore accidental tap; otherwise place.
      if (hasPanned.current) {
        hasPanned.current = false;
        return;
      }
      placeAtClientPoint(e.clientX, e.clientY);
    },
    [isPlacingAsset, placeAtClientPoint],
  );

  const handleAssetDragEnd = useCallback(
    (assetId: string, e: React.MouseEvent | React.TouchEvent) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      let clientX: number, clientY: number;

      if ("touches" in e) {
        clientX = e.changedTouches[0].clientX;
        clientY = e.changedTouches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }

      const x = Math.max(
        0,
        Math.min(
          100,
          ((clientX - rect.left - translate?.x) / (rect.width * scale)) * 100,
        ),
      );
      const y = Math.max(
        0,
        Math.min(
          100,
          ((clientY - rect.top - translate?.y) / (rect.height * scale)) * 100,
        ),
      );

      onAssetDrag(assetId, x, y);
    },
    [onAssetDrag, scale, translate],
  );

  const handleAssetClick = useCallback(
    (assetId: string) => {
      onAssetSelect?.(assetId);
    },
    [onAssetSelect],
  );

  return (
    <div className="relative w-full">
      {/* Zoom Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 shadow-md bg-background/90 backdrop-blur-sm"
          onClick={handleZoomIn}
          title="Zoom in"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 shadow-md bg-background/90 backdrop-blur-sm"
          onClick={handleZoomOut}
          title="Zoom out"
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 shadow-md bg-background/90 backdrop-blur-sm"
          onClick={handleFitToScreen}
          title="Fit to screen"
        >
          <Maximize className="h-4 w-4" />
        </Button>
      </div>

      {/* Scale indicator */}
      {scale !== 1 && (
        <div className="absolute top-3 left-3 z-20 bg-background/90 backdrop-blur-sm rounded px-2 py-1 text-xs font-medium shadow-sm">
          {Math.round(scale * 100)}%
        </div>
      )}

      {/* Viewport */}
      <div
        ref={containerRef}
        className={`relative w-full h-[48vh] max-h-[520px] sm:h-auto sm:aspect-video bg-muted rounded-lg overflow-hidden ${
          isPlacingAsset
            ? "cursor-crosshair"
            : isPanning
              ? "cursor-grabbing"
              : "cursor-grab"
        }`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        style={{ touchAction: isPlacingAsset ? "manipulation" : "none" }}
      >
        <div
          style={{
            transform: `translate(${translate?.x}px, ${translate?.y}px) scale(${scale})`,
            transformOrigin: "0 0",
            width: "100%",
            height: "100%",
            position: "relative",
          }}
        >
          <img
            src={imageUrl}
            alt="Floor plan"
            className="w-full h-full object-contain"
            onLoad={() => setImageLoaded(true)}
            draggable={false}
          />

          {imageLoaded &&
            assets?.map((asset) => (
              <AssetMarker
                key={asset?.id}
                asset={asset}
                onDragEnd={(e) => handleAssetDragEnd(asset?.id, e)}
                onClick={() => handleAssetClick(asset?.id)}
                isSelected={selectedAssetId === asset?.id}
              />
            ))}
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-2 left-2 bg-background/90 backdrop-blur-sm rounded-lg p-2 text-xs z-10">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-status-compliant" />
            <span>Compliant</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-status-non-compliant" />
            <span>Non-Compliant</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-status-attention" />
            <span>Attention</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-status-in-progress" />
            <span>In Progress</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-status-not-inspected" />
            <span>Not Inspected</span>
          </div>
        </div>
      </div>
    </div>
  );
};
