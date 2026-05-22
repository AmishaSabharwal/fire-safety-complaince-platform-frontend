import { useState, useRef, useEffect } from "react";
import { getAssetTypeIcon } from "@/lib/assetTypes";

interface AssetMarkerProps {
  asset: any;
  onDragEnd: (e: React.MouseEvent | React.TouchEvent) => void;
  onClick?: () => void;
  isSelected?: boolean;
}

const statusColors: Record<string, string> = {
  compliant: "bg-status-compliant",
  non_compliant: "bg-status-non-compliant",
  requires_inspection: "bg-status-attention",
  work_in_progress: "bg-status-in-progress",
  not_inspected: "bg-status-not-inspected",
};

const statusBorderColors: Record<string, string> = {
  compliant: "border-status-compliant",
  non_compliant: "border-status-non-compliant",
  requires_inspection: "border-status-attention",
  work_in_progress: "border-status-in-progress",
  not_inspected: "border-status-not-inspected",
};

export const AssetMarker = ({
  asset,
  onDragEnd,
  onClick,
  isSelected,
}: AssetMarkerProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const markerRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false);

  const x = Number(asset.floor_plan_x) || 50;
  const y = Number(asset.floor_plan_y) || 50;

  const bgColor =
    statusColors[asset.compliance_status] || statusColors.not_inspected;
  const borderColor =
    statusBorderColors[asset.compliance_status] ||
    statusBorderColors.not_inspected;
  const Icon = getAssetTypeIcon(asset.asset_type);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    hasMoved.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };
    setPosition({ x: 0, y: 0 });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    hasMoved.current = false;
    startPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    setPosition({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - startPos.current.x;
      const dy = e.clientY - startPos.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved.current = true;
      setPosition({ x: dx, y: dy });
    };

    const handleTouchMove = (e: TouchEvent) => {
      const dx = e.touches[0].clientX - startPos.current.x;
      const dy = e.touches[0].clientY - startPos.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved.current = true;
      setPosition({ x: dx, y: dy });
    };

    const handleEnd = (e: MouseEvent | TouchEvent) => {
      setIsDragging(false);
      setPosition({ x: 0, y: 0 });
      if (hasMoved.current) {
        onDragEnd(e as any);
      } else {
        onClick?.();
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("touchend", handleEnd);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleEnd);
    };
  }, [isDragging, onDragEnd, onClick]);

  return (
    <div
      ref={markerRef}
      data-asset-marker
      className={`absolute flex items-center justify-center w-8 h-8 -ml-4 -mt-4 rounded-full border-2 cursor-grab active:cursor-grabbing shadow-lg transition-all hover:shadow-xl ${bgColor} ${borderColor} ${
        isDragging ? "z-50 scale-110" : "z-10"
      } ${isSelected ? "ring-2 ring-primary ring-offset-2 scale-125 z-40" : ""}`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: isDragging
          ? `translate(${position.x}px, ${position.y}px)`
          : undefined,
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      <Icon className="h-4 w-4 text-white drop-shadow" />
    </div>
  );
};
