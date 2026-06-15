import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Plus, Layers, Image, ChevronRight, Eye } from "lucide-react";
import { FloorDialog } from "./FloorDialog";
import { useNavigate } from "react-router-dom";
import { listAssets } from "@/services/assets";
import { updateBuilding } from "@/services/buildings";
import type { Floor } from "@/services/floors";
import { useAuth } from "@/hooks/useAuth";
import { ConfirmActionModal } from "@/components/modals/ConfirmActionModal";
import { useToast } from "@/hooks/use-toast";

interface FloorsListProps {
  building: any;
  floors: Floor[];
}

export const FloorsList = ({ building, floors }: FloorsListProps) => {
  const buildingId = building?.id;
  const totalFloors = building?.total_floors || 0;
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [shouldUpdateTotalFloors, setShouldUpdateTotalFloors] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  // Fetch asset counts per floor
  const { data: assetCounts } = useQuery({
    queryKey: ["floor-asset-counts", buildingId],
    queryFn: async () => {
      const floorIds = floors?.map((f) => f?.id);
      if (floorIds.length === 0) return {};
      const assets = await listAssets({ building: buildingId });
      const counts: Record<string, number> = {};
      assets.forEach((a: any) => {
        const fId = a?.floor || a?.floor_id;
        if (fId && floorIds.includes(fId)) {
          counts[fId] = (counts[fId] || 0) + 1;
        }
      });
      return counts;
    },
    enabled: floors?.length > 0,
  });

  const handleSuccess = async () => {
    if (shouldUpdateTotalFloors) {
      try {
        await updateBuilding(buildingId, { total_floors: floors.length + 1 });
        queryClient.invalidateQueries({ queryKey: ["building", buildingId] });
      } catch (err: any) {
        console.error("Failed to update total_floors", err);
        toast({
          title: "Warning",
          description:
            "Floor was created, but failed to automatically update the building's total floors count.",
          variant: "destructive",
        });
      }
      setShouldUpdateTotalFloors(false);
    }

    queryClient.invalidateQueries({
      queryKey: ["building-floors", buildingId],
    });
    queryClient.invalidateQueries({
      queryKey: ["floor-asset-counts", buildingId],
    });
    setDialogOpen(false);
  };

  const sortedFloors = [...floors].sort(
    (a, b) => a?.floor_number - b?.floor_number,
  );

  // Group by block
  const groups: Record<string, typeof sortedFloors> = {};
  sortedFloors?.forEach((floor) => {
    const block = (floor as any).block || "General";
    if (!groups[block]) groups[block] = [];
    groups[block].push(floor);
  });

  const groupKeys = Object.keys(groups).sort((a, b) => {
    if (a === "General") return 1;
    if (b === "General") return -1;
    return a.localeCompare(b);
  });

  const hasMultipleGroups =
    groupKeys?.length > 1 ||
    (groupKeys?.length === 1 && groupKeys[0] !== "General");

  const renderFloorRow = (floor: Floor) => {
    const count = assetCounts?.[floor?.id] || 0;
    return (
      <div
        key={floor?.id}
        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors group cursor-pointer"
        onClick={() => navigate(`/floors/${floor?.id}`)}
      >
        <div className="flex items-center justify-center w-8 h-8 rounded bg-muted text-xs font-bold">
          {floor?.floor_number}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">
            {floor?.name || floor?.floor_name}
          </p>
          {floor?.notes && (
            <p className="text-xs text-muted-foreground truncate">
              {floor?.notes}
            </p>
          )}
        </div>
        {floor?.zone && (
          <Badge variant="outline" className="text-xs shrink-0">
            {floor?.zone}
          </Badge>
        )}
        {count > 0 && (
          <Badge variant="secondary" className="text-xs shrink-0">
            {count} asset{count !== 1 ? "s" : ""}
          </Badge>
        )}
        {floor?.floor_plan_url && (
          <Image className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-8 w-8 opacity-50 group-hover:opacity-100 transition-opacity"
          onClick={() => navigate(`/floors/${floor?.id}`)}
          title="View Floor Details"
        >
          <Eye className="h-4 w-4 text-muted-foreground" />
        </Button>
      </div>
    );
  };

  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">Floors</h3>
            {canAddCustomer && (
              <Button
                size="sm"
                onClick={() => {
                  if (totalFloors > 0 && floors.length >= totalFloors) {
                    setShowWarning(true);
                  } else {
                    setDialogOpen(true);
                  }
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Floor
              </Button>
            )}
          </div>

          {floors?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Layers className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No floors yet</p>
              <Button
                variant="link"
                onClick={() => {
                  if (totalFloors > 0 && floors.length >= totalFloors) {
                    setShowWarning(true);
                  } else {
                    setDialogOpen(true);
                  }
                }}
              >
                Add your first floor
              </Button>
            </div>
          ) : hasMultipleGroups ? (
            <div className="space-y-3">
              {groupKeys?.map((block) => (
                <BlockGroup
                  key={block}
                  blockName={block}
                  floors={groups[block]}
                  assetCounts={assetCounts || {}}
                  renderFloorRow={renderFloorRow}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">{sortedFloors?.map(renderFloorRow)}</div>
          )}
        </CardContent>
      </Card>

      <ConfirmActionModal
        isOpen={showWarning}
        onClose={() => setShowWarning(false)}
        title="Add Extra Floor?"
        description={`You initially specified that this building has ${totalFloors} floors, but you are about to add more. If you continue, the total floors value for the building will be automatically updated.`}
        onConfirm={() => {
          setShouldUpdateTotalFloors(true);
          setShowWarning(false);
          setDialogOpen(true);
        }}
      />

      <FloorDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setShouldUpdateTotalFloors(false); // Reset if closed without success
          }
        }}
        buildingId={buildingId}
        onSuccess={handleSuccess}
      />
    </>
  );
};

const BlockGroup = ({
  blockName,
  floors,
  assetCounts,
  renderFloorRow,
}: {
  blockName: string;
  floors: Floor[];
  assetCounts: Record<string, number>;
  renderFloorRow: (floor: Floor) => React.ReactNode;
}) => {
  const [open, setOpen] = useState(true);
  const totalAssets = floors?.reduce(
    (sum, f) => sum + (assetCounts[f?.id] || 0),
    0,
  );

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 w-full p-2 rounded-lg hover:bg-muted/50 transition-colors">
        <ChevronRight
          className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`}
        />
        <span className="font-semibold text-sm">{blockName}</span>
        <Badge variant="outline" className="text-xs ml-auto">
          {floors?.length} floor{floors?.length !== 1 ? "s" : ""}
          {totalAssets > 0 &&
            ` • ${totalAssets} asset${totalAssets !== 1 ? "s" : ""}`}
        </Badge>
      </CollapsibleTrigger>
      <CollapsibleContent className="pl-6 space-y-2 mt-2">
        {floors?.map(renderFloorRow)}
      </CollapsibleContent>
    </Collapsible>
  );
};
