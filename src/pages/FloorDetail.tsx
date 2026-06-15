import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate, Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getFloor, uploadFloorPlan } from "@/services/floors";
import { listAssets, updateAssetPosition } from "@/services/assets";
import { Upload, Plus, Loader2, QrCode, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { FloorPlanViewer } from "@/components/floorplan/FloorPlanViewer";
import { AssetSidePanel } from "@/components/floorplan/AssetSidePanel";
import { AssetDialog } from "@/components/assets/AssetDialog";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

const FloorDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [placingAsset, setPlacingAsset] = useState(false);
  const [pendingPosition, setPendingPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");
  const { data: floor, isLoading } = useQuery({
    queryKey: ["floor", id],
    queryFn: () => getFloor(id!),
    enabled: !!id,
  });

  const { data: assets, refetch: refetchAssets } = useQuery({
    queryKey: ["floor-assets", id],
    queryFn: () => listAssets({ floor: id }),
    enabled: !!id,
  });

  const selectedAsset = assets?.find((a) => a?.id === selectedAssetId) || null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !floor) return;
    setUploading(true);
    try {
      await uploadFloorPlan(floor?.id, file);
      toast({ title: "Floor plan uploaded successfully" });
      queryClient.invalidateQueries({ queryKey: ["floor", id] });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFloorPlanClick = (x: number, y: number) => {
    if (!placingAsset) return;
    setPendingPosition({ x, y });
    setAssetDialogOpen(true);
    setPlacingAsset(false);
  };

  const handleAssetDrag = async (assetId: string, x: number, y: number) => {
    try {
      await updateAssetPosition(assetId, x, y);
      refetchAssets();
    } catch {
      toast({
        title: "Failed to update asset position",
        variant: "destructive",
      });
    }
  };

  const handleAssetSuccess = () => {
    refetchAssets();
    setAssetDialogOpen(false);
    setPendingPosition(null);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!floor) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Floor not found</p>
          <Button variant="link" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </AppLayout>
    );
  }

  const building = (floor as any).buildings ?? {
    id: (floor as any).building,
    name: (floor as any).building_name,
  };
  const customer =
    (floor as any).buildings?.customers ?? (floor as any).customer ?? null;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <Breadcrumb>
          <BreadcrumbList className="flex flex-wrap gap-y-1">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/customers">Customers</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {customer && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={`/customers/${building?.customer_id}`}>
                      {customer?.name}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            {building && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={`/buildings/${building?.id}`}>
                      {building?.name}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{floor?.floor_name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 mt-0.5"
              onClick={() => navigate(`/buildings/${building?.id}`)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold leading-tight">
                {floor?.floor_name} (Floor {floor?.floor_number})
              </h1>
              <p className="text-muted-foreground break-words">
                {building?.name} • {customer?.name}
              </p>
            </div>
          </div>
          {canAddCustomer && (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileUpload}
              />
              <Button
                className="w-full sm:w-auto"
                variant="outline"
                onClick={() => fileInputRef?.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                {floor?.floor_plan_url ? "Replace Plan" : "Upload Plan"}
              </Button>
              {floor?.floor_plan_url && (
                <Button
                  className="w-full sm:w-auto"
                  variant={placingAsset ? "secondary" : "default"}
                  onClick={() => setPlacingAsset(!placingAsset)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {placingAsset ? "Cancel Placement" : "Tag Asset"}
                </Button>
              )}
            </div>
          )}
        </div>

        {placingAsset && (
          <Card className="border-dashed border-2 border-primary bg-primary/5">
            <CardContent className="py-3 text-center text-sm">
              Click on the floor plan to place a new asset marker
            </CardContent>
          </Card>
        )}

        {/* Floor Plan - full width */}
        <Card className="p-0 overflow-hidden">
          <CardContent className="p-2">
            {floor?.floor_plan_url ? (
              <FloorPlanViewer
                imageUrl={floor?.floor_plan_url}
                assets={assets || []}
                onFloorPlanClick={handleFloorPlanClick}
                onAssetDrag={handleAssetDrag}
                isPlacingAsset={placingAsset}
                selectedAssetId={selectedAssetId}
                onAssetSelect={(id) => setSelectedAssetId(id)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed rounded-lg">
                <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">
                  No floor plan uploaded
                </p>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef?.current?.click()}
                >
                  Upload Floor Plan
                </Button>
              </div>
            )}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm z-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Assets table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Assets on this floor ({assets?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {(assets?.length || 0) === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8 px-4">
                No assets registered on this floor yet.
                {floor?.floor_plan_url &&
                  " Click 'Tag Asset' and place it on the floor plan."}
              </p>
            ) : (
              <>
                {/* Mobile: card list (no horizontal scroll) */}
                <div className="space-y-3 p-4 sm:hidden">
                  {assets?.map((asset: any) => {
                    const isSelected = selectedAssetId === asset?.id;
                    const complianceLabel =
                      asset?.compliance_status?.replace(/_/g, " ") ||
                      "Not inspected";
                    const lastInspected = asset?.last_service_date
                      ? format(
                          new Date(asset?.last_service_date),
                          "dd MMM yyyy",
                        )
                      : "—";

                    return (
                      <button
                        key={asset?.id}
                        type="button"
                        onClick={() => setSelectedAssetId(asset?.id)}
                        className={`w-full rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isSelected ? "border-primary/40 bg-primary/5" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <StatusDot status={asset?.compliance_status} />
                              <p className="truncate text-sm font-medium">
                                {asset?.asset_reference || "—"}
                              </p>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {getAssetTypeLabel(asset?.asset_type)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {asset?.qr_code && (
                              <QrCode className="h-4 w-4 text-muted-foreground" />
                            )}
                            <Badge
                              variant="outline"
                              className="text-[10px] capitalize"
                            >
                              {complianceLabel}
                            </Badge>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-[10px] font-medium text-muted-foreground">
                              Fire Rating
                            </p>
                            <p className="mt-1 text-xs">
                              {asset?.fire_rating || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-medium text-muted-foreground">
                              Last Inspected
                            </p>
                            <p className="mt-1 text-xs">{lastInspected}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Desktop/tablet: table */}
                <div className="hidden sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10"></TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Fire Rating</TableHead>
                        <TableHead>Compliance</TableHead>
                        <TableHead className="hidden md:table-cell">
                          Last Inspected
                        </TableHead>
                        <TableHead className="w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assets?.map((asset: any) => {
                        const complianceLabel =
                          asset?.compliance_status?.replace(/_/g, " ") ||
                          "Not inspected";
                        return (
                          <TableRow
                            key={asset?.id}
                            className={`cursor-pointer transition-colors ${selectedAssetId === asset?.id ? "bg-primary/5" : ""}`}
                            onClick={() => setSelectedAssetId(asset?.id)}
                          >
                            <TableCell className="px-3">
                              <StatusDot status={asset?.compliance_status} />
                            </TableCell>
                            <TableCell className="font-medium text-sm">
                              {asset?.asset_reference}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {getAssetTypeLabel(asset?.asset_type)}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {asset?.fire_rating || "—"}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="text-[10px] capitalize"
                              >
                                {complianceLabel}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                              {asset?.last_service_date
                                ? format(
                                    new Date(asset?.last_service_date),
                                    "dd MMM yyyy",
                                  )
                                : "—"}
                            </TableCell>
                            <TableCell className="pl-3 pr-8">
                              {asset?.qr_code && (
                                <QrCode className="h-4 w-4 text-muted-foreground" />
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Asset Side Panel */}
      <AssetSidePanel
        asset={selectedAsset}
        open={!!selectedAssetId && !!selectedAsset}
        onOpenChange={(open) => {
          if (!open) setSelectedAssetId(null);
        }}
        floorName={floor?.floor_name}
        buildingName={building?.name}
      />

      <AssetDialog
        open={assetDialogOpen}
        onOpenChange={setAssetDialogOpen}
        floorId={floor?.id}
        initialPosition={pendingPosition}
        onSuccess={handleAssetSuccess}
      />
    </AppLayout>
  );
};

const StatusDot = ({ status }: { status: string }) => {
  const colorClass =
    {
      compliant: "bg-status-compliant",
      non_compliant: "bg-status-non-compliant",
      requires_inspection: "bg-status-attention",
      work_in_progress: "bg-status-in-progress",
      not_inspected: "bg-status-not-inspected",
    }[status] || "bg-status-not-inspected";

  return <span className={`h-3 w-3 rounded-full ${colorClass}`} />;
};

export default FloorDetail;
