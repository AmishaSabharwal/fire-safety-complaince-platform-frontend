import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getBuildingSurvey,
  updateBuildingSurveyStatus,
} from "@/services/surveys";
import { listFloors } from "@/services/floors";
import { getBuilding } from "@/services/buildings";
import { listAssets } from "@/services/assets";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import { SurveyFloorPlanViewer } from "@/components/floorplan/SurveyFloorPlanViewer";
import { AssetSurveyPanel } from "@/components/surveys/AssetSurveyPanel";
import {
  Building2,
  MapPin,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  Send,
  Package,
  GripVertical,
} from "lucide-react";
import { toast } from "sonner";
import { SubmitSurveyDialog } from "@/components/modals/SubmitSurveyDialog";

type FloorWithAssets = {
  id: string;
  name: string;
  floor_number: number;
  floor_plan_url: string | null;
  [key: string]: any;
  assets: (any & { surveys: any[] })[];
};

export default function BuildingSurveySession() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [showMyAssetsOnly, setShowMyAssetsOnly] = useState(true);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [showSplitView, setShowSplitView] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const [splitRatio, setSplitRatio] = useState(0.5);
  const splitDragRef = useRef<{
    pointerId: number;
    containerLeft: number;
    containerWidth: number;
  } | null>(null);
  const { canCreate } = useAuth();
  const canCreateSurveys = canCreate("surveys");

  const beginSplitDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!splitContainerRef.current) return;
    const rect = splitContainerRef.current.getBoundingClientRect();
    splitDragRef.current = {
      pointerId: event.pointerId,
      containerLeft: rect.left,
      containerWidth: rect.width,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const updateSplitDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = splitDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const next =
      (event.clientX - drag.containerLeft) / (drag.containerWidth || 1);
    const clamped = Math.min(0.75, Math.max(0.25, next));
    setSplitRatio(clamped);
    event.preventDefault();
  };

  const endSplitDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = splitDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    splitDragRef.current = null;
    event.preventDefault();
  };

  const { data: buildingSurvey, isLoading: loadingSurvey } = useQuery({
    queryKey: ["building-survey", id],
    queryFn: async () => {
      const data = await getBuildingSurvey(id!);
      let address = "";
      try {
        const buildingData = await getBuilding(data.building);
        address = buildingData.address || "";
      } catch (e) {}

      return {
        ...data,
        buildings: {
          id: data?.building,
          name: data?.building_name || "",
          address: address,
          customers: data?.customer_name ? { name: data?.customer_name } : null,
        },
      };
    },
    enabled: !!id,
  });

  const { data: floors, isLoading: loadingFloors } = useQuery({
    queryKey: [
      "building-floors-with-surveys",
      buildingSurvey?.buildings?.id,
      id,
    ],
    queryFn: async () => {
      const buildingId = buildingSurvey!.buildings?.id;

      const floorsData = await listFloors({ building: buildingId });
      const allAssets = await listAssets({
        floor__building: buildingId,
        page_size: 1000,
      });

      const breakdownMap = new Map();
      if ((buildingSurvey as any)?.floor_breakdown) {
        (buildingSurvey as any).floor_breakdown.forEach((fb: any) => {
          breakdownMap.set(fb.floor_id, fb);
        });
      }

      // 4. Determine the valid scope of floors and assets from the breakdown
      const scopedFloorIds = new Set(breakdownMap.keys());
      const scopedAssetIds = new Set();
      breakdownMap.forEach((fb: any) => {
        fb.assets?.forEach((a: any) => scopedAssetIds.add(a.asset_id));
      });

      // 5. Merge and filter into the expected shape
      const floorsWithAssets: FloorWithAssets[] = floorsData
        .filter((floor) => scopedFloorIds.has(floor.id)) // Only show floors that are in scope
        .map((floor) => {
          const fbData = breakdownMap.get(floor.id) || { assets: [] };

          // Only include assets that are actually in the survey scope
          const floorAssets = allAssets.filter(
            (a) =>
              (a?.floor === floor?.id || (a?.floor as any)?.id === floor?.id) &&
              scopedAssetIds.has(a.id),
          );

          const assetsWithSurveys = floorAssets.map((asset) => {
            const surveyInfo = fbData.assets?.find(
              (sa: any) => sa.asset_id === asset?.id,
            );
            const surveys = surveyInfo
              ? [{ id: surveyInfo?.survey_id, status: surveyInfo?.status }]
              : [];
            return { ...asset, surveys };
          });

          return { ...floor, assets: assetsWithSurveys } as FloorWithAssets;
        });

      return floorsWithAssets;
    },
    enabled: !!buildingSurvey?.buildings?.id,
  });

  useEffect(() => {
    if (floors && floors?.length > 0 && !selectedFloorId) {
      setSelectedFloorId(floors[0].id);
    }
  }, [floors, selectedFloorId]);

  useEffect(() => {
    if (!isPanelOpen) {
      setShowSplitView(false);
      setSplitRatio(0.5);
      return;
    }
    if (!selectedAssetId) return;

    // Let the Sheet mount first, then animate into split view.
    const timeoutId = window.setTimeout(() => setShowSplitView(true), 30);
    return () => window.clearTimeout(timeoutId);
  }, [isPanelOpen, selectedAssetId]);

  // Auto-open asset sheet if ?asset= is present in URL
  useEffect(() => {
    const assetIdParam = searchParams.get("asset");
    if (assetIdParam && floors && floors.length > 0) {
      const floorWithAsset = floors.find((f: any) =>
        f.assets.some(
          (a: any) => a.id === assetIdParam || a.id === Number(assetIdParam),
        ),
      );
      if (floorWithAsset) {
        setSelectedFloorId(floorWithAsset.id);
        setSelectedAssetId(assetIdParam);
        setIsPanelOpen(true);
      }
    }
  }, [searchParams, floors]);

  // Detect if this survey has multiple surveyors (FRA flow)
  const hasMultipleSurveyors = (() => {
    const breakdown = (buildingSurvey as any)?.floor_breakdown || [];
    const surveyorIds = new Set<string>();
    breakdown.forEach((f: any) =>
      f.assets?.forEach((a: any) => {
        if (a.surveyor_id) surveyorIds.add(a.surveyor_id);
      }),
    );
    return surveyorIds.size > 1;
  })();

  // Filter floors/assets based on My Assets toggle OR specific asset param
  const filteredFloors = floors
    ?.map((floor) => {
      const assetIdParam = searchParams.get("asset");
      let visibleAssets = floor.assets;

      if (assetIdParam) {
        // STRICT FILTER: If an asset was specified, hide everything else!
        visibleAssets = visibleAssets.filter(
          (a: any) => a.id === assetIdParam || a.id === Number(assetIdParam),
        );
      } else if (hasMultipleSurveyors && showMyAssetsOnly) {
        visibleAssets = visibleAssets.filter((asset) => {
          const surveyInfo = (buildingSurvey as any)?.floor_breakdown
            ?.find((f: any) =>
              f.assets?.some((a: any) => a.asset_id === asset.id),
            )
            ?.assets?.find((a: any) => a.asset_id === asset.id);
          return surveyInfo?.surveyor_id === user?.id;
        });
      }

      return { ...floor, assets: visibleAssets };
    })
    .filter((floor) => floor.assets.length > 0); // Hide floors that have no visible assets in current view

  const currentFloor = filteredFloors?.find((f) => f.id === selectedFloorId);
  const selectedAsset = currentFloor?.assets.find(
    (a) => a.id === selectedAssetId,
  );
  const currentAssetSurvey = selectedAsset?.surveys[0];

  const floorTotals = {
    total: filteredFloors?.reduce((acc, f) => acc + f.assets.length, 0) || 0,
    completed:
      filteredFloors?.reduce(
        (acc, f) =>
          acc +
          f.assets?.filter(
            (a) =>
              a?.surveys?.length > 0 &&
              !["draft", "in_progress"].includes(a?.surveys[0].status),
          ).length,
        0,
      ) || 0,
  };

  const getProgressFromBreakdown = (surveyData: any) => {
    const floorBreakdown = Array.isArray(surveyData?.floor_breakdown)
      ? surveyData.floor_breakdown
      : [];

    const totals = floorBreakdown.reduce(
      (
        acc: { total: number; completed: number; started: number },
        floor: any,
      ) => {
        const assets = Array.isArray(floor?.assets) ? floor?.assets : [];
        acc.total += assets?.length;
        acc.completed += assets?.filter(
          (a: any) =>
            a?.status && !["draft", "in_progress"].includes(a?.status),
        ).length;
        acc.started += assets?.filter(
          (a: any) => a?.status && a?.status !== "not_started",
        ).length;
        return acc;
      },
      { total: 0, completed: 0, started: 0 },
    );

    return totals;
  };

  const breakdownTotals = getProgressFromBreakdown(buildingSurvey);
  const totalAssets =
    breakdownTotals?.total > 0 ? breakdownTotals?.total : floorTotals?.total;
  const completedAssets =
    breakdownTotals?.total > 0
      ? breakdownTotals?.completed
      : floorTotals?.completed;
  const progressPercentage =
    totalAssets > 0 ? (completedAssets / totalAssets) * 100 : 0;
  const allAssetsCompleted = totalAssets > 0 && completedAssets === totalAssets;

  const syncBuildingSurveyStatus = async () => {
    if (!id) return;

    const latest = await getBuildingSurvey(id);
    const { total, completed, started } = getProgressFromBreakdown(latest);
    let currentStatus = latest.status;

    if (currentStatus === "draft" && started > 0) {
      await updateBuildingSurveyStatus(id, "in_progress");
      currentStatus = "in_progress";
    }

    if (currentStatus === "in_progress" && total > 0 && completed === total) {
      await updateBuildingSurveyStatus(id, "completed");
      currentStatus = "completed";
    }

    if (currentStatus === "completed" && completed < total) {
      await updateBuildingSurveyStatus(id, "in_progress");
      currentStatus = "in_progress";
    }
  };

  const submitMutation = useMutation({
    mutationFn: async (signature?: string) => {
      const latest = await getBuildingSurvey(id!);
      const { total, completed, started } = getProgressFromBreakdown(latest);
      let currentStatus = latest.status;

      if (currentStatus === "draft" && started > 0) {
        await updateBuildingSurveyStatus(id!, "in_progress");
        currentStatus = "in_progress";
      }

      if (currentStatus === "in_progress" && total > 0 && completed === total) {
        await updateBuildingSurveyStatus(id!, "completed");
        currentStatus = "completed";
      }

      if (currentStatus === "submitted") return;

      if (currentStatus !== "completed") {
        throw new Error(
          "Complete all asset surveys before submitting the building survey.",
        );
      }
      await updateBuildingSurveyStatus(id!, "submitted", { signature });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["building-survey", id] });
      queryClient.invalidateQueries({ queryKey: ["building-surveys-list"] });
      queryClient.invalidateQueries({ queryKey: ["building-surveys"] });
      toast.success("Building survey submitted for review");
      navigate("/surveys");
    },
    onError: (error) => {
      toast.error("Failed to submit: " + error.message);
    },
  });

  const handleAssetClick = (assetId: string) => {
    setSelectedAssetId(assetId);
    setIsPanelOpen(true);
  };

  const handlePanelClose = async () => {
    setIsPanelOpen(false);
    setSelectedAssetId(null);
    await queryClient.invalidateQueries({ queryKey: ["building-survey", id] });

    try {
      await syncBuildingSurveyStatus();
      await queryClient.invalidateQueries({
        queryKey: ["building-survey", id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["building-surveys-list"],
      });
      await queryClient.invalidateQueries({ queryKey: ["building-surveys"] });
      await queryClient.invalidateQueries({
        queryKey: [
          "building-floors-with-surveys",
          buildingSurvey?.buildings?.id,
          id,
        ],
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to sync building survey status.";
      toast.error(message);
    }
  };

  const getAssetSurveyStatus = (asset: any) => {
    if (asset?.surveys?.length === 0) return "not_started" as const;
    const survey = asset?.surveys[0];
    if (survey.status === "draft" || survey.status === "in_progress")
      return "in_progress" as const;
    return "completed" as const;
  };

  const submitDialogSections = useMemo(() => {
    if (!floors) return [];

    return floors?.map((floor) => ({
      code: floor?.id,
      name: floor?.name,
      items: (floor?.assets || []).map((asset) => {
        const status = getAssetSurveyStatus(asset);

        return {
          id: asset?.id,
          label: asset?.asset_reference || asset?.name || asset?.id,
          value:
            status === "completed"
              ? ("pass" as const)
              : status === "in_progress"
                ? ("na" as const)
                : ("" as const),
        };
      }),
    }));
  }, [floors]);

  const getFloorProgress = (floor: FloorWithAssets) => {
    const total = floor?.assets?.length;
    const completed = floor?.assets?.filter(
      (a) =>
        a?.surveys?.length > 0 &&
        !["draft", "in_progress"].includes(a?.surveys[0].status),
    ).length;
    return { total, completed };
  };

  if (loadingSurvey || loadingFloors) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!buildingSurvey) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold">Survey not found</h2>
          <Button onClick={() => navigate("/surveys")} className="mt-4">
            Back to Surveys
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                onClick={() => navigate("/surveys")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h1 className="min-w-0 break-words text-xl font-bold sm:text-2xl">
                {buildingSurvey?.buildings?.name}
              </h1>
              <Badge
                variant={
                  buildingSurvey?.status === "submitted"
                    ? "default"
                    : buildingSurvey?.status === "completed"
                      ? "secondary"
                      : "outline"
                }
              >
                {buildingSurvey?.status.replace("_", " ")}
              </Badge>
            </div>
            <p className="ml-0 flex items-center gap-1 text-sm text-muted-foreground sm:ml-10">
              <MapPin className="h-4 w-4" />
              <span className="break-words">
                {buildingSurvey?.buildings?.address || "No address available"}
              </span>
            </p>
            {/* My Assets / All Assets toggle — only shown in multi-surveyor (FRA) surveys */}
            {hasMultipleSurveyors && (
              <div className="ml-0 flex items-center gap-1 sm:ml-10">
                <div className="flex items-center bg-muted rounded-md p-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={showMyAssetsOnly ? "default" : "ghost"}
                    className="h-7 text-xs"
                    onClick={() => setShowMyAssetsOnly(true)}
                  >
                    My Assets
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={!showMyAssetsOnly ? "default" : "ghost"}
                    className="h-7 text-xs"
                    onClick={() => setShowMyAssetsOnly(false)}
                  >
                    All Assets
                  </Button>
                </div>
              </div>
            )}
          </div>
          {canCreateSurveys &&
            buildingSurvey?.status !== "quotation_created" && (
              <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
                <Button
                  className="w-full sm:w-auto"
                  onClick={() => setShowSubmitDialog(true)}
                  disabled={
                    !allAssetsCompleted ||
                    submitMutation.isPending ||
                    buildingSurvey?.status === "submitted"
                  }
                >
                  <Send className="h-4 w-4 mr-2" />
                  {buildingSurvey?.status === "submitted"
                    ? "Submitted"
                    : "Submit Survey"}
                </Button>
              </div>
            )}
        </div>

        <Card>
          <CardContent className="py-4">
            <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium">Overall Progress</span>
              <span className="text-sm text-muted-foreground">
                {completedAssets} of {totalAssets} assets surveyed
              </span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </CardContent>
        </Card>

        {filteredFloors && filteredFloors.length > 0 ? (
          <Tabs
            value={selectedFloorId || ""}
            onValueChange={setSelectedFloorId}
          >
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-2 overflow-visible rounded-lg bg-muted/50 p-1">
              {filteredFloors.map((floor) => {
                const { total, completed } = getFloorProgress(floor);
                return (
                  <TabsTrigger
                    key={floor?.id}
                    value={floor?.id}
                    className="flex h-auto min-h-10 items-center gap-2 whitespace-normal px-3 py-2 text-left"
                  >
                    <Layers className="h-4 w-4" />
                    {floor?.name}
                    <Badge
                      variant={
                        completed === total && total > 0
                          ? "default"
                          : "secondary"
                      }
                      className="ml-1 text-xs"
                    >
                      {completed}/{total}
                    </Badge>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {filteredFloors.map((floor) => (
              <TabsContent key={floor.id} value={floor.id} className="mt-4">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <CardTitle className="text-lg">{floor?.name}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Package className="h-4 w-4" />
                          {floor?.assets?.length} assets
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {floor?.floor_plan_url ? (
                      <SurveyFloorPlanViewer
                        imageUrl={floor?.floor_plan_url}
                        assets={floor?.assets}
                        onAssetClick={handleAssetClick}
                        getAssetStatus={getAssetSurveyStatus}
                        selectedAssetId={selectedAssetId}
                      />
                    ) : (
                      <div className="border-2 border-dashed rounded-lg p-8 text-center">
                        <Layers className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <h3 className="font-medium mb-2">
                          No Floor Plan Available
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Select assets from the list below to survey them
                        </p>
                        <div className="grid gap-2 max-w-md mx-auto">
                          {floor?.assets?.map((asset) => {
                            const status = getAssetSurveyStatus(asset);
                            return (
                              <Button
                                key={asset?.id}
                                variant="outline"
                                className="justify-between"
                                onClick={() => handleAssetClick(asset?.id)}
                              >
                                <span>{asset?.asset_reference}</span>
                                <Badge
                                  variant={
                                    status === "completed"
                                      ? "default"
                                      : status === "in_progress"
                                        ? "secondary"
                                        : "outline"
                                  }
                                >
                                  {status === "completed" && (
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                  )}
                                  {status === "in_progress" && (
                                    <Clock className="h-3 w-3 mr-1" />
                                  )}
                                  {status.replace("_", " ")}
                                </Badge>
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-sm sm:gap-6">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-muted border-2 border-muted-foreground/50" />
                        <span>Not Started</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-primary" />
                        <span>In Progress</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-accent" />
                        <span>Completed</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <Card className="p-8 text-center">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No floors found</h3>
            <p className="text-muted-foreground">
              This building doesn't have any floors configured
            </p>
          </Card>
        )}
      </div>

      <Sheet open={isPanelOpen} onOpenChange={setIsPanelOpen}>
        <SheetContent className="w-screen max-w-none p-0 sm:w-screen sm:max-w-none">
          <div
            ref={splitContainerRef}
            className="flex h-full w-full flex-col lg:flex-row overflow-hidden"
          >
            <div
              className={[
                "hidden lg:flex flex-col border-r bg-background p-0 overflow-hidden",
                "transition-all duration-500 ease-[cubic-bezier(0.32,0,0.2,1)]",
                showSplitView ? "opacity-100" : "lg:w-0   opacity-0",
              ].join(" ")}
              style={
                showSplitView
                  ? {
                      width: `${Math.round(splitRatio * 1000) / 10}%`,
                      minWidth: 360,
                    }
                  : undefined
              }
            >
              <div className="flex h-full flex-col min-w-0">
                <div className="px-4 pt-4">
                  <SheetHeader>
                    <SheetTitle className="text-base">
                      {selectedAsset?.asset_reference
                        ? `Floor map — ${selectedAsset.asset_reference}`
                        : "Floor map"}
                    </SheetTitle>
                  </SheetHeader>
                </div>
                <div className="mt-4 flex-1">
                  {currentFloor?.floor_plan_url ? (
                    <SurveyFloorPlanViewer
                      imageUrl={currentFloor.floor_plan_url}
                      assets={currentFloor.assets as any}
                      onAssetClick={handleAssetClick}
                      getAssetStatus={getAssetSurveyStatus as any}
                      selectedAssetId={selectedAssetId}
                      fill
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-lg border bg-muted/20 p-6 text-center">
                      <div>
                        <h3 className="font-medium mb-2">
                          No Floor Plan Available
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Add a floor plan to view the asset location.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {showSplitView && (
              <div
                className="hidden lg:flex w-3 shrink-0 items-stretch justify-center bg-background"
                onPointerDown={beginSplitDrag}
                onPointerMove={updateSplitDrag}
                onPointerUp={endSplitDrag}
                onPointerCancel={endSplitDrag}
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize panels"
                style={{ cursor: "col-resize", touchAction: "none" }}
              >
                <div className="relative flex h-full w-full items-center justify-center">
                  <div className="absolute inset-y-2 w-px bg-border" />
                  <div className="z-10 rounded-full border bg-background px-1.5 py-1 shadow-sm">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </div>
            )}
            <div
              className={[
                "w-full overflow-y-auto p-4 sm:p-6",
                "transition-all duration-500 ease-[cubic-bezier(0.32,0,0.2,1)]",
                showSplitView ? "lg:flex-1" : "lg:w-full",
              ].join(" ")}
            >
              <SheetHeader>
                <SheetTitle className="sr-only">
                  {selectedAsset?.asset_reference || "Asset Survey"}
                </SheetTitle>
              </SheetHeader>

              <div className="lg:hidden mb-4">
                <div className="mb-2">
                  <h3 className="text-sm font-medium">
                    {selectedAsset?.asset_reference
                      ? `Floor map — ${selectedAsset.asset_reference}`
                      : "Floor map"}
                  </h3>
                </div>
                <div className="h-[40vh] min-h-[260px]">
                  {currentFloor?.floor_plan_url ? (
                    <SurveyFloorPlanViewer
                      imageUrl={currentFloor.floor_plan_url}
                      assets={currentFloor.assets as any}
                      onAssetClick={handleAssetClick}
                      getAssetStatus={getAssetSurveyStatus as any}
                      selectedAssetId={selectedAssetId}
                      fill
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-lg border bg-muted/20 p-6 text-center">
                      <div>
                        <h3 className="font-medium mb-2">
                          No Floor Plan Available
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Add a floor plan to view the asset location.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {selectedAssetId && (
                <AssetSurveyPanel
                  assetId={selectedAssetId}
                  buildingSurveyId={id!}
                  existingSurveyId={currentAssetSurvey?.id}
                  onComplete={handlePanelClose}
                  onClose={handlePanelClose}
                  onDraftSaved={async () => {
                    try {
                      await syncBuildingSurveyStatus();
                      await queryClient.invalidateQueries({
                        queryKey: ["building-survey", id],
                      });
                      await queryClient.invalidateQueries({
                        queryKey: ["building-surveys-list"],
                      });
                      await queryClient.invalidateQueries({
                        queryKey: ["building-surveys"],
                      });
                      await queryClient.invalidateQueries({
                        queryKey: [
                          "building-floors-with-surveys",
                          buildingSurvey?.buildings?.id,
                          id,
                        ],
                      });
                    } catch (e: unknown) {
                      console.error("Failed to sync:", e);
                    }
                  }}
                />
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <SubmitSurveyDialog
        isOpen={showSubmitDialog}
        onClose={() => setShowSubmitDialog(false)}
        onConfirm={(signatureDataUrl) => {
          submitMutation.mutate(signatureDataUrl);
          setShowSubmitDialog(false);
        }}
        isSubmitting={submitMutation.isPending}
        checklistSections={submitDialogSections}
        assetCode={buildingSurvey?.buildings?.name}
        assetType={buildingSurvey?.buildings?.address || undefined}
      />
    </AppLayout>
  );
}
