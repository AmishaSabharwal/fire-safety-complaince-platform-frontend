import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FileText, FolderOpen, MapPin, PackageSearch } from "lucide-react";

import { JobAssign } from "@/components/jobs/jobAssign";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { getAsset, type AssetDetail } from "@/services/assets";
import {
  getBuilding,
  listBuildingSitePackDocuments,
} from "@/services/buildings";
import { getCustomer } from "@/services/customers";
import { listFloors } from "@/services/floors";
import { listTeamMembers } from "@/services/teams";
import { getWorkOrder, listWorkOrderDefects } from "@/services/workOrders";

type JobTab = "overview" | "assets" | "tasks" | "documents";

function asNumber(value: any, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function percent(done: number, total: number) {
  if (!total) return 0;
  return Math.round((done / total) * 100);
}

function statusLabel(value: any) {
  return String(value || "pending").replace(/_/g, " ");
}

function isComplete(value: any) {
  const status = statusLabel(value).toLowerCase();
  return (
    status === "completed" || status === "complete" || status === "resolved"
  );
}

function fileName(doc: any) {
  return doc?.file_name || doc?.name || doc?.label || "Site pack document";
}

function floorLabel(asset?: AssetDetail, floorId?: string | null) {
  return asset?.floor_name || asset?.floor || floorId || "Unassigned";
}

function initials(value: any) {
  const parts = String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "JD";
  return `${parts[0]?.[0] || ""}${parts.length > 1 ? parts[parts.length - 1]?.[0] || "" : parts[0]?.[1] || ""}`.toUpperCase();
}

function ProgressLine({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "h-1.5 overflow-hidden rounded-full bg-slate-100",
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-blue-600"
        style={{ width: `${Math.max(0, Math.min(value, 100))}%` }}
      />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="text-center">
      <div className="text-[10px] font-semibold text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-bold text-slate-950">{value}</div>
    </div>
  );
}

export default function JobDetails() {
  const { id } = useParams<{ id: string }>();
  const workOrderId = String(id || "").trim();
  const [activeTab, setActiveTab] = useState<JobTab>("overview");

  const { data: wo, isLoading: woLoading } = useQuery({
    queryKey: ["work-order-details", workOrderId],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const customerId = String((wo as any)?.customer || "").trim();
  const buildingId = String((wo as any)?.building || "").trim();
  const teamId = String((wo as any)?.team || "").trim();

  const { data: customer } = useQuery({
    queryKey: ["work-order-details", workOrderId, "customer", customerId],
    queryFn: async () => getCustomer(customerId),
    enabled: !!customerId,
    retry: 1,
  });

  const { data: building } = useQuery({
    queryKey: ["work-order-details", workOrderId, "building", buildingId],
    queryFn: async () => getBuilding(buildingId),
    enabled: !!buildingId,
    retry: 1,
  });

  const { data: floors = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "floors", buildingId],
    queryFn: async () => listFloors({ building: buildingId }),
    enabled: !!buildingId,
    retry: 1,
  });

  const { data: sitePacks = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "site-packs", buildingId],
    queryFn: async () => listBuildingSitePackDocuments(buildingId),
    enabled: !!buildingId,
    retry: 1,
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "team-members", teamId],
    queryFn: async () => {
      const res = await listTeamMembers(teamId);
      return Array.isArray(res) ? res : [];
    },
    enabled: !!teamId,
    retry: 1,
  });

  const { data: defects = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "defects"],
    queryFn: async () => {
      const res = await listWorkOrderDefects(workOrderId);
      return Array.isArray(res) ? res : [];
    },
    enabled: !!workOrderId,
    retry: 1,
  });

  const assetIds = useMemo(() => {
    return Array.from(
      new Set(
        (defects as any[])
          .map((defect) => String(defect?.asset || "").trim())
          .filter(Boolean),
      ),
    );
  }, [defects]);

  const { data: assetsById = {} } = useQuery<Record<string, AssetDetail>>({
    queryKey: [
      "work-order-details",
      workOrderId,
      "defect-assets",
      assetIds.join(","),
    ],
    queryFn: async () => {
      const results = await Promise.all(
        assetIds.map(async (assetId) => {
          try {
            return [assetId, await getAsset(assetId)] as const;
          } catch {
            return [assetId, null] as const;
          }
        }),
      );

      return results.reduce<Record<string, AssetDetail>>(
        (acc, [assetId, asset]) => {
          if (asset) acc[assetId] = asset;
          return acc;
        },
        {},
      );
    },
    enabled: assetIds.length > 0,
    retry: 1,
  });

  const defectiveAssets = useMemo(() => {
    const map = new Map<string, { asset?: AssetDetail; defects: any[] }>();
    (defects as any[]).forEach((defect) => {
      const assetId = String(defect?.asset || "").trim() || "unknown";
      const current = map.get(assetId) || {
        asset: assetsById[assetId],
        defects: [],
      };
      current.defects.push(defect);
      map.set(assetId, current);
    });
    return Array.from(map.entries()).map(([assetId, value]) => ({
      assetId,
      ...value,
    }));
  }, [assetsById, defects]);

  const floorSummary = useMemo(() => {
    const floorMap = new Map<
      string,
      {
        floor: string;
        assetCount: number;
        assetIds: Set<string>;
        completedDefects: number;
        totalDefects: number;
      }
    >();

    floors.forEach((floor: any) => {
      const label =
        floor.floor_name || floor.name || `Floor ${floor.floor_number}`;
      floorMap.set(label, {
        floor: label,
        assetCount: asNumber(floor.asset_count),
        assetIds: new Set(),
        completedDefects: 0,
        totalDefects: 0,
      });
    });

    defectiveAssets.forEach(({ asset, assetId, defects: assetDefects }) => {
      const label = floorLabel(asset);
      const current = floorMap.get(label) || {
        floor: label,
        assetCount: 0,
        assetIds: new Set<string>(),
        completedDefects: 0,
        totalDefects: 0,
      };

      const resolvedAssetId = String(asset?.id || assetId || "").trim();
      if (resolvedAssetId) current.assetIds.add(resolvedAssetId);
      current.assetCount = Math.max(current.assetCount, current.assetIds.size);
      current.completedDefects += assetDefects.filter((defect) =>
        isComplete(defect?.status),
      ).length;
      current.totalDefects += assetDefects.length;
      floorMap.set(label, current);
    });

    return Array.from(floorMap.values()).map(
      ({ assetIds: _assetIds, ...floor }) => floor,
    );
  }, [defectiveAssets, floors]);

  const totalFloors =
    floors.length || asNumber((building as any)?.total_floors);
  const totalAssets =
    asNumber((building as any)?.asset_count) ||
    defectiveAssets.length ||
    assetIds.length;
  const completedTasks = (defects as any[]).filter((defect) =>
    isComplete(defect?.status),
  ).length;
  const totalTasks = (defects as any[]).length;
  const completedAssets = defectiveAssets.filter(({ defects: assetDefects }) =>
    assetDefects.every((defect) => isComplete(defect?.status)),
  ).length;
  const overallProgress = percent(
    completedTasks || completedAssets,
    totalTasks || totalAssets,
  );
  const address = [
    (building as any)?.address,
    (building as any)?.city,
    (building as any)?.postcode,
  ]
    .filter(Boolean)
    .join(", ");
  const logoUrl = String(
    (customer as any)?.company_logo ||
      (customer as any)?.logo_url ||
      (wo as any)?.customer_logo ||
      "",
  ).trim();
  const logoName =
    (customer as any)?.name ||
    (wo as any)?.customer_name ||
    (building as any)?.name;

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50 p-6 font-sans">
        <div className="mb-4">
          <h1 className="text-2xl font-bold leading-tight text-slate-950">
            Job Details
          </h1>
          <p className="text-sm font-medium text-slate-500">
            Detailed view of the current work order status and requirements.
          </p>
        </div>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-100 bg-white">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={`${logoName || "Company"} logo`}
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <span className="text-sm font-black text-sky-700">
                    {initials(logoName || "Job Details")}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold text-slate-950">
                  {(building as any)?.name ||
                    (wo as any)?.building_name ||
                    (woLoading ? "Loading..." : "Job Details")}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                  <span>
                    {(building as any)?.reference_code ||
                      (wo as any)?.work_order_number ||
                      `WO-${workOrderId}`}
                  </span>
                  <span>
                    {(customer as any)?.name || (wo as any)?.customer_name}
                  </span>
                  {address && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {address}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 items-center gap-5 sm:grid-cols-4 lg:min-w-[420px]">
              <Metric label="Total Floors" value={totalFloors || "N/A"} />
              <Metric label="Total Assets" value={totalAssets || "N/A"} />
              <Metric label="Completed" value={completedTasks || 0} />
              <div className="flex justify-center">
                <div className="grid h-14 w-14 place-items-center rounded-full border-[6px] border-blue-600 bg-white text-xs font-bold text-slate-950">
                  {overallProgress}%
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as JobTab)}
          className="mt-5"
        >
          <TabsList className="h-auto w-full justify-start rounded-none border-b border-slate-200 bg-transparent p-0">
            {[
              ["overview", "Overview"],
              ["assets", "Asset"],
              ["tasks", "Tasks"],
              ["documents", "Documents"],
            ].map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 text-xs font-bold text-slate-500 shadow-none data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:text-blue-600 data-[state=active]:shadow-none"
              >
                {label}
                {value === "assets" && defectiveAssets.length > 0 && (
                  <span className="ml-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="mt-5">
            <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)_340px]">
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardContent className="p-5">
                  <h2 className="text-sm font-bold text-slate-950">
                    Building Information
                  </h2>
                  <div className="mt-5 space-y-4 text-xs">
                    <div>
                      <div className="font-semibold text-slate-500">
                        Address
                      </div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {address || "N/A"}
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-500">
                        Building Type
                      </div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {(building as any)?.building_type || "N/A"}
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-500">
                        Construction Year
                      </div>
                      <div className="mt-1 font-semibold text-slate-900">
                        {(building as any)?.year_built || "N/A"}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 bg-white shadow-sm">
                <CardContent className="p-5">
                  <h2 className="text-sm font-bold text-slate-950">
                    Floor Summary
                  </h2>
                  <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
                    <div className="grid grid-cols-12 bg-slate-50 px-4 py-3 text-[11px] font-bold text-slate-500">
                      <div className="col-span-5">Floor</div>
                      <div className="col-span-2 text-center">Assets</div>
                      <div className="col-span-5">Progress</div>
                    </div>
                    {floorSummary.length === 0 ? (
                      <div className="p-5 text-sm text-slate-500">
                        No floor information found.
                      </div>
                    ) : (
                      floorSummary.map((floor) => {
                        const value = percent(
                          floor.completedDefects,
                          floor.totalDefects,
                        );
                        return (
                          <div
                            key={floor.floor}
                            className="grid grid-cols-12 items-center border-t border-slate-100 px-4 py-4 text-xs"
                          >
                            <div className="col-span-5 font-bold text-slate-950">
                              {floor.floor}
                            </div>
                            <div className="col-span-2 text-center font-bold text-slate-950">
                              {floor.assetCount}
                            </div>
                            <div className="col-span-5 flex items-center gap-3">
                              <ProgressLine value={value} className="flex-1" />
                              <span className="w-9 text-right font-bold text-slate-950">
                                {value}%
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 bg-white shadow-sm">
                <CardContent className="p-5">
                  <h2 className="text-sm font-bold text-slate-950">
                    Building Progress
                  </h2>
                  <div className="mt-5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-500">
                      Overall Progress
                    </span>
                    <span className="font-bold text-slate-950">
                      {overallProgress}%
                    </span>
                  </div>
                  <ProgressLine value={overallProgress} className="mt-3" />
                  <div className="mt-6 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Assets Completed
                      </span>
                      <span className="font-bold text-slate-950">
                        {completedAssets} (
                        {percent(completedAssets, totalAssets)}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                        Assets Pending
                      </span>
                      <span className="font-bold text-slate-950">
                        {Math.max(totalAssets - completedAssets, 0)} (
                        {percent(
                          Math.max(totalAssets - completedAssets, 0),
                          totalAssets,
                        )}
                        %)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                        Tasks Completed
                      </span>
                      <span className="font-bold text-slate-950">
                        {completedTasks} ({percent(completedTasks, totalTasks)}
                        %)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        Tasks Pending
                      </span>
                      <span className="font-bold text-slate-950">
                        {Math.max(totalTasks - completedTasks, 0)} (
                        {percent(
                          Math.max(totalTasks - completedTasks, 0),
                          totalTasks,
                        )}
                        %)
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="assets" className="mt-5">
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                    <PackageSearch className="h-4 w-4 text-blue-600" />
                    Assets With Defects
                  </h2>
                  <Badge variant="secondary" className="font-bold">
                    {defectiveAssets.length} Assets
                  </Badge>
                </div>

                {defectiveAssets.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                    No defective assets found for this work order.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <div className="grid grid-cols-12 bg-slate-50 px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <div className="col-span-3">Asset</div>
                      <div className="col-span-2">Floor</div>
                      <div className="col-span-2">Type</div>
                      <div className="col-span-2">Defects</div>
                      <div className="col-span-3">Status</div>
                    </div>
                    {defectiveAssets.map(
                      ({ assetId, asset, defects: assetDefects }) => {
                        const complete = assetDefects.every((defect) =>
                          isComplete(defect?.status),
                        );
                        return (
                          <div
                            key={assetId}
                            className="grid grid-cols-12 items-center border-t border-slate-100 px-4 py-4 text-xs"
                          >
                            <div className="col-span-3 min-w-0">
                              <div className="truncate font-bold text-slate-950">
                                {asset?.asset_reference || assetId}
                              </div>
                              <div className="truncate font-medium text-slate-500">
                                {asset?.name || "Asset"}
                              </div>
                            </div>
                            <div className="col-span-2 font-semibold text-slate-700">
                              {floorLabel(asset)}
                            </div>
                            <div className="col-span-2 capitalize text-slate-600">
                              {String(asset?.asset_type || "N/A").replace(
                                /_/g,
                                " ",
                              )}
                            </div>
                            <div className="col-span-2">
                              <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50">
                                {assetDefects.length}
                              </Badge>
                            </div>
                            <div className="col-span-3">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "font-bold",
                                  complete
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : "border-amber-200 bg-amber-50 text-amber-700",
                                )}
                              >
                                {complete ? "Completed" : "Pending"}
                              </Badge>
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tasks" className="mt-5">
            <JobAssign
              workOrderId={workOrderId}
              defects={defects as any}
              members={teamMembers}
            />
          </TabsContent>

          <TabsContent value="documents" className="mt-5">
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                    <FolderOpen className="h-4 w-4 text-blue-600" />
                    Site Pack Documents
                  </h2>
                  <Badge variant="secondary" className="font-bold">
                    {sitePacks.length} Files
                  </Badge>
                </div>

                {sitePacks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                    No site pack documents found for this work order building.
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {sitePacks.map((doc: any) => (
                      <a
                        key={doc.id}
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:bg-blue-50/40"
                      >
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-950">
                            {fileName(doc)}
                          </div>
                          <div className="mt-1 truncate text-xs font-medium text-slate-500">
                            {doc.label || doc.key || "Site pack"}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
