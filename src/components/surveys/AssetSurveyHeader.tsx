import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { getAssetTypeIcon, getAssetTypeLabel } from "@/lib/assetTypes";
import type { AssetDetail } from "@/services/assets";
import { Building2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";

type ChecklistStats = {
  checked: number;
  total: number;
  fails: number;
};

function formatDate(value?: string | null) {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function StatPair({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 h-10 flex flex-col justify-center">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold text-foreground whitespace-nowrap">{value}</p>
    </div>
  );
}

export function AssetSurveyHeader({
  asset,
  surveyStartedAt,
  stats,
}: {
  asset: AssetDetail;
  surveyStartedAt?: string | null;
  stats: ChecklistStats;
}) {
  const lastServiceDate = formatDate(asset?.last_service_date);
  const surveyStarted = formatDate(surveyStartedAt);
  const AssetIcon = useMemo(() => getAssetTypeIcon(asset.asset_type), [asset.asset_type]);
  const assetTypeLabel = useMemo(() => getAssetTypeLabel(asset.asset_type), [asset.asset_type]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const assetImageUrl = useMemo(() => {
    const asAny = asset as any;
    const direct = asAny?.image_url || asAny?.photo_url || asAny?.thumbnail_url;
    if (direct) return String(direct);

    const parts = Array.isArray(asAny?.parts) ? asAny.parts : [];
    for (const part of parts) {
      const partImages = (part as any)?.images;
      if (Array.isArray(partImages) && partImages[0]?.image_url) return String(partImages[0].image_url);
    }

    return null;
  }, [asset]);

  return (
    // FIX 1: replaced from-sky-50/60 to-background with from-sky-50 to-white
    // so the gradient renders reliably across all Tailwind setups
    <div className="relative rounded-xl border bg-gradient-to-b from-sky-50 to-white p-3 sm:p-4 sm:mr-8">
      <div className="absolute right-3 top-3 flex items-center gap-2">
        {stats.fails > 0 && (
          <Badge variant="destructive" className="text-[10px]">
            {stats.fails} fail{stats.fails !== 1 ? "s" : ""}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {stats.checked}/{stats.total}
        </span>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="flex gap-4 min-w-0 sm:w-[460px] lg:w-[500px] sm:flex-none">
          <div className="relative h-48 w-48 sm:h-56 sm:w-56 overflow-hidden rounded-xl bg-muted/40 flex items-center justify-center shrink-0 self-stretch">
            {assetImageUrl ? (
              <img
                src={assetImageUrl}
                alt="Asset"
                onClick={() => setPreviewOpen(true)}
                className="h-full w-full object-cover cursor-pointer hover:opacity-80 transition"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-red-500/10 text-red-600 dark:text-red-400">
                <AssetIcon className="h-8 w-8" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex flex-col justify-center pt-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-0">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Asset ID</p>
                <h2 className="text-xl font-semibold text-foreground leading-none truncate">{asset.asset_reference}</h2>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Asset Type</p>
                <p className="text-sm font-medium text-foreground truncate">{assetTypeLabel}</p>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Fire Rating</p>
                <p className="text-sm font-medium text-foreground truncate">{asset?.fire_rating || "—"}</p>
              </div>
            </div>

            {asset?.building_name && (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-0 sm:items-center min-w-0">
                <div className="hidden sm:block" />
                <div className="min-w-0 sm:col-start-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Building</p>
                  <Badge
                    variant="secondary"
                    className="mt-1 inline-flex items-center gap-2 bg-transparent p-0 text-sm font-medium text-foreground shadow-none border-0 min-w-0 max-w-full"
                  >
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{asset.building_name}</span>
                  </Badge>
                </div>
                <div className="hidden sm:block" />
              </div>
            )}
          </div>
        </div>

        <div className="hidden sm:block w-px bg-border self-stretch" />


        <div className="min-w-[180px] sm:flex-1 flex flex-col gap-3 sm:pl-3 pt-4">
          <div className="grid grid-cols-2 gap-x-10 gap-y-4">
            <StatPair label="Last Service Date" value={lastServiceDate || "Never Serviced"} />
            <StatPair label="Inspection Interval" value={`Every ${asset.service_interval_months || 6} Months`} />
            <StatPair label="Client / Contract" value={asset.customer_name || "N/A"} />
            <StatPair label="Survey Started" value={surveyStarted || "New Session"} />
          </div>
        </div>
      </div>
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl p-8">
          <DialogHeader>
            <DialogTitle>{asset.asset_reference} Preview</DialogTitle>
          </DialogHeader>

          {assetImageUrl && (
            <div className="flex items-center justify-center">
              <img
                src={assetImageUrl}
                alt="Preview"
                className="h-[500px] w-[500px] rounded-md object-cover border"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}


