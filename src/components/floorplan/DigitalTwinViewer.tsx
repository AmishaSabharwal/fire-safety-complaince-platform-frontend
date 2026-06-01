import { useState, useMemo, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text, Html } from "@react-three/drei";
import * as THREE from "three";

interface FloorData {
  id: string;
  floor_name: string;
  floor_number: number;
  floor_plan_url: string | null;
}

interface AssetData {
  id: string;
  asset_reference: string;
  asset_type: string;
  compliance_status: string;
  floor_id: string;
  floor_plan_x: number | null;
  floor_plan_y: number | null;
}

interface DigitalTwinViewerProps {
  floors: FloorData[];
  assets: AssetData[];
  exploded: boolean;
  selectedFloorId: string | null;
  onAssetClick?: (assetId: string) => void;
}

const FLOOR_SPACING_NORMAL = 0.3;
const FLOOR_SPACING_EXPLODED = 2.5;
const PLANE_SIZE = 10;

const complianceColor: Record<string, string> = {
  compliant: "#22c55e",
  non_compliant: "#ef4444",
  requires_inspection: "#f59e0b",
  not_inspected: "#94a3b8",
  work_in_progress: "#3b82f6",
};

const complianceLabel: Record<string, string> = {
  compliant: "Compliant",
  non_compliant: "Non-Compliant",
  requires_inspection: "Requires Inspection",
  not_inspected: "Not Inspected",
  work_in_progress: "Work in Progress",
};

function AssetMarker({
  asset,
  onAssetClick,
}: {
  asset: AssetData;
  onAssetClick?: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const color = complianceColor[asset.compliance_status] || "#94a3b8";
  const x = (asset.floor_plan_x! / 100) * PLANE_SIZE - PLANE_SIZE / 2;
  const z = (asset.floor_plan_y! / 100) * PLANE_SIZE - PLANE_SIZE / 2;

  return (
    <group position={[x, 0.15, z]}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onAssetClick?.(asset.id);
        }}
        onPointerOver={(e) => {
          (e.object as THREE.Mesh).scale.setScalar(1.3);
          document.body.style.cursor = "pointer";
          setHovered(true);
        }}
        onPointerOut={(e) => {
          (e.object as THREE.Mesh).scale.setScalar(1);
          document.body.style.cursor = "auto";
          setHovered(false);
        }}
      >
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.3}
        />
      </mesh>
      {hovered && (
        <Html
          position={[0, 0.35, 0]}
          center
          distanceFactor={8}
          style={{ pointerEvents: "none" }}
        >
          <div className="bg-popover text-popover-foreground border rounded-lg shadow-lg px-3 py-2 min-w-[160px] text-xs whitespace-nowrap">
            <p className="font-semibold text-sm">{asset.asset_reference}</p>
            <p className="text-muted-foreground capitalize">
              {asset.asset_type.replace(/_/g, " ")}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: color }}
              />
              <span>
                {complianceLabel[asset.compliance_status] ||
                  asset.compliance_status}
              </span>
            </div>
            <p className="text-muted-foreground mt-1.5 text-[10px]">
              Click to view details →
            </p>
          </div>
        </Html>
      )}
    </group>
  );
}

function FloorPlane({
  floor,
  yPosition,
  assets,
  visible,
  onAssetClick,
}: {
  floor: FloorData;
  yPosition: number;
  assets: AssetData[];
  visible: boolean;
  onAssetClick?: (id: string) => void;
}) {
  const texture = useFloorTexture(floor.floor_plan_url);

  if (!visible) return null;

  return (
    <group position={[0, yPosition, 0]}>
      {/* Floor plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[PLANE_SIZE, PLANE_SIZE]} />
        <meshStandardMaterial
          map={texture}
          color={texture ? undefined : "#e2e8f0"}
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Floor border */}
      <lineSegments rotation={[-Math.PI / 2, 0, 0]}>
        <edgesGeometry
          args={[new THREE.PlaneGeometry(PLANE_SIZE, PLANE_SIZE)]}
        />
        <lineBasicMaterial color="#64748b" />
      </lineSegments>

      {/* Floor label */}
      <Text
        position={[-PLANE_SIZE / 2 - 0.3, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.3}
        color="#475569"
        anchorX="right"
      >
        {floor.floor_name}
      </Text>

      {/* Asset markers */}
      {assets.map((asset) => {
        if (asset.floor_plan_x == null || asset.floor_plan_y == null)
          return null;
        return (
          <AssetMarker
            key={asset.id}
            asset={asset}
            onAssetClick={onAssetClick}
          />
        );
      })}
    </group>
  );
}

function useFloorTexture(url: string | null) {
  const texture = useMemo(() => {
    if (!url) return null;
    try {
      const loader = new THREE.TextureLoader();
      const tex = loader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    } catch {
      return null;
    }
  }, [url]);
  return texture;
}

function Scene({
  floors,
  assets,
  exploded,
  selectedFloorId,
  onAssetClick,
}: DigitalTwinViewerProps) {
  const sortedFloors = useMemo(
    () => [...floors].sort((a, b) => a.floor_number - b.floor_number),
    [floors],
  );

  const spacing = exploded ? FLOOR_SPACING_EXPLODED : FLOOR_SPACING_NORMAL;
  const totalHeight = (sortedFloors.length - 1) * spacing;

  const assetsByFloor = useMemo(() => {
    const map: Record<string, AssetData[]> = {};
    for (const a of assets) {
      if (!map[a.floor_id]) map[a.floor_id] = [];
      map[a.floor_id].push(a);
    }
    return map;
  }, [assets]);

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={0.8} />
      <OrbitControls
        makeDefault
        enablePan
        enableZoom
        enableRotate
        maxPolarAngle={Math.PI / 2}
        minDistance={3}
        maxDistance={30}
      />

      {sortedFloors.map((floor, i) => {
        const y = i * spacing - totalHeight / 2;
        const visible = !selectedFloorId || selectedFloorId === floor.id;
        return (
          <FloorPlane
            key={floor.id}
            floor={floor}
            yPosition={y}
            assets={assetsByFloor[floor.id] || []}
            visible={visible}
            onAssetClick={onAssetClick}
          />
        );
      })}
    </>
  );
}

export const DigitalTwinViewer = (props: DigitalTwinViewerProps) => {
  return (
    <div className="w-full h-full min-h-[500px] rounded-lg border bg-muted/30">
      <Canvas camera={{ position: [8, 8, 8], fov: 50 }}>
        <Suspense fallback={null}>
          <Scene {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
};
