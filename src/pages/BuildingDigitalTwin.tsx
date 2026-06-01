import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { getBuilding } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import { ArrowLeft, Loader2, Layers, Box } from "lucide-react";
import { DigitalTwinViewer } from "@/components/floorplan/DigitalTwinViewer";
import { DigitalTwinInfoCard } from "@/components/floorplan/DigitalTwinInfoCard";

const BuildingDigitalTwin = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [exploded, setExploded] = useState(false);
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  const { data: building, isLoading: buildingLoading } = useQuery({
    queryKey: ["building", id],
    queryFn: () => getBuilding(id!),
    enabled: !!id,
  });

  const { data: floors = [] } = useQuery({
    queryKey: ["building-floors", id],
    queryFn: () => listFloors({ building: id }),
    enabled: !!id,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["building-assets-twin", id],
    queryFn: async () => {
      const floorIds = floors.map((f) => f.id);
      if (floorIds.length === 0) return [];
      const allAssets = await listAssets({ building: id });
      return allAssets;
    },
    enabled: floors.length > 0,
  });

  const twinAssets = useMemo(() => {
    return (assets as any[]).map((a) => ({
      id: a.id,
      asset_reference: a.asset_reference,
      asset_type: a.asset_type,
      compliance_status: a.compliance_status,
      floor_id: a.floor_id ?? a.floor,
      floor_plan_x: a.floor_plan_x ?? a.position_x ?? null,
      floor_plan_y: a.floor_plan_y ?? a.position_y ?? null,
    }));
  }, [assets]);

  if (buildingLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!building) {
    return (
      <AppLayout>
        <div className="text-center py-8">
          <p className="text-muted-foreground">Building not found</p>
          <Button variant="link" onClick={() => navigate("/buildings")}>
            Back to buildings
          </Button>
        </div>
      </AppLayout>
    );
  }

  const floorsWithBlueprints = floors.filter((f) => f.floor_plan_url);

  return (
    <AppLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/buildings/${id}`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Box className="h-5 w-5" />
              Digital Twin — {building.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              Interactive 2.5D view • {floors.length} floors •{" "}
              {twinAssets.length} assets
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4">
          {/* 3D Viewer + Legend column */}
          <div className="flex flex-col gap-2">
            {/* Fixed-height viewer */}
            <div className="h-[600px]">
              {floorsWithBlueprints.length === 0 && floors.length > 0 ? (
                <div className="h-full flex flex-col items-center justify-center border rounded-lg bg-muted/30">
                  <Layers className="h-12 w-12 text-muted-foreground mb-3" />
                  <p className="text-muted-foreground text-sm mb-1">
                    No blueprints uploaded yet
                  </p>
                  <p className="text-muted-foreground text-xs mb-4">
                    Upload floor plans in the building form to see them here in
                    3D
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/buildings/${id}/edit`)}
                  >
                    Upload Blueprints
                  </Button>
                </div>
              ) : (
                <DigitalTwinViewer
                  floors={floors}
                  assets={twinAssets}
                  exploded={exploded}
                  selectedFloorId={selectedFloorId}
                  onAssetClick={(assetId) => setSelectedAssetId(assetId)}
                />
              )}
            </div>

            {/* Legend — always visible below viewer, wraps on small screens */}
            <Card>
              <CardHeader className="pb-1 pt-3 px-3">
                <CardTitle className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                  Legend
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 pb-3 pt-0">
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {[
                    { label: "Compliant", color: "#22c55e" },
                    { label: "Non-Compliant", color: "#ef4444" },
                    { label: "Requires Inspection", color: "#f59e0b" },
                    { label: "Not Inspected", color: "#94a3b8" },
                    { label: "Work in Progress", color: "#3b82f6" },
                  ].map(({ label, color }) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-[11px] leading-none whitespace-nowrap text-muted-foreground">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Controls */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">View Controls</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="explode" className="text-sm">
                    Explode Floors
                  </Label>
                  <Switch
                    id="explode"
                    checked={exploded}
                    onCheckedChange={setExploded}
                  />
                </div>
                {selectedFloorId && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setSelectedFloorId(null)}
                  >
                    Show All Floors
                  </Button>
                )}
                {selectedAssetId && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setSelectedAssetId(null)}
                  >
                    Clear Asset Selection
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Floor list */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Layers className="h-4 w-4" /> Floors
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {floors.map((floor) => {
                  const floorAssets = twinAssets.filter(
                    (a) => a.floor_id === floor.id,
                  );
                  const isSelected = selectedFloorId === floor.id;
                  return (
                    <button
                      key={floor.id}
                      onClick={() =>
                        setSelectedFloorId(isSelected ? null : floor.id)
                      }
                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{floor.floor_name}</span>
                        <div className="flex items-center gap-1">
                          {floor.floor_plan_url && (
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1 ${
                                isSelected
                                  ? "border-primary-foreground/50 text-primary-foreground"
                                  : ""
                              }`}
                            >
                              BP
                            </Badge>
                          )}
                          <Badge
                            variant="secondary"
                            className={`text-[10px] px-1 ${
                              isSelected
                                ? "bg-primary-foreground/20 text-primary-foreground"
                                : ""
                            }`}
                          >
                            {floorAssets.length}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Building/Asset Info */}
            {id && (
              <DigitalTwinInfoCard
                buildingId={id}
                selectedAssetId={selectedAssetId}
                onClearAsset={() => setSelectedAssetId(null)}
                floorsCount={floors.length}
                assetsCount={twinAssets.length}
              />
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default BuildingDigitalTwin;
