import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, PackageSearch } from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getAsset, type AssetDetail } from "@/services/assets";
import { listWorkOrderDefects } from "@/services/workOrders";

function statusLabel(value: any) {
  return String(value || "pending").replace(/_/g, " ");
}

function isComplete(value: any) {
  const status = statusLabel(value).toLowerCase();
  return (
    status === "completed" || status === "complete" || status === "resolved"
  );
}

function floorLabel(asset?: AssetDetail, floorId?: string | null) {
  return asset?.floor_name || asset?.floor || floorId || "Unassigned";
}

export default function JobAssets() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const workOrderId = String(id || "").trim();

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

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50 p-6 font-sans">
        <div className="mb-5 flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="bg-white"
            onClick={() => navigate(`/work-orders/jobs/${workOrderId}/details`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold leading-tight text-slate-950">
              Assets With Defects
            </h1>
            <p className="text-sm font-medium text-slate-500">
              Check and verify assets assigned to this job.
            </p>
          </div>
        </div>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <PackageSearch className="h-4 w-4 text-slate-950" />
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
                      <button
                        key={assetId}
                        type="button"
                        onClick={() =>
                          navigate(
                            `/work-orders/jobs/${workOrderId}/tasks?assetId=${encodeURIComponent(assetId)}`,
                          )
                        }
                        className="grid w-full grid-cols-12 items-center border-t border-slate-100 px-4 py-4 text-left text-xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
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
                      </button>
                    );
                  },
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
