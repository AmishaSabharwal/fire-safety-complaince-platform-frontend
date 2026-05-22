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
  return dt.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatPair({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 h-10 flex flex-col justify-center">
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
      <p className="text-[13px] leading-tight font-semibold text-foreground truncate">
        {value}
      </p>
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
  const AssetIcon = useMemo(
    () => getAssetTypeIcon(asset.asset_type),
    [asset.asset_type],
  );
  const assetTypeLabel = useMemo(
    () => getAssetTypeLabel(asset.asset_type),
    [asset.asset_type],
  );
  const [previewOpen, setPreviewOpen] = useState(false);

  const assetImageUrl = useMemo(() => {
    const asAny = asset as any;
    const direct = asAny?.image_url || asAny?.photo_url || asAny?.thumbnail_url;
    if (direct) return String(direct);

    const parts = Array.isArray(asAny?.parts) ? asAny.parts : [];
    for (const part of parts) {
      const partImages = (part as any)?.images;
      if (Array.isArray(partImages) && partImages[0]?.image_url)
        return String(partImages[0].image_url);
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
        <div className="flex gap-4 min-w-0 sm:w-[320px] lg:w-[360px] sm:flex-none">
          <div className="relative h-20 w-20 sm:h-[88px] sm:w-[88px] overflow-hidden rounded-xl bg-muted/40 flex items-center justify-center shrink-0 self-stretch">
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

          <div className="min-w-0 flex flex-col justify-center pt-2">
            <div className="grid grid-cols-2 gap-2 sm:[grid-template-columns:minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-x-4 sm:gap-y-2">
              <div className="min-w-0 col-span-2 sm:col-span-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  Asset ID
                </p>
                <h2 className="text-base sm:text-lg font-semibold text-foreground leading-tight truncate">
                  {asset.asset_reference}
                </h2>
              </div>

              {asset?.building_name && (
                <div className="min-w-0 col-span-2 sm:col-span-1 sm:pl-1">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                    Building
                  </p>
                  <div className="mt-1 flex min-w-0 items-start gap-2">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground mt-[2px]" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold leading-tight text-foreground whitespace-normal break-words">
                        {asset.building_name}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  Asset Type
                </p>
                <p className="text-[13px] font-medium text-foreground leading-tight truncate">
                  {assetTypeLabel}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  Fire Rating
                </p>
                <p className="text-[13px] font-medium text-foreground leading-tight truncate">
                  {asset?.fire_rating || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden sm:block w-px bg-border self-stretch" />

        <div className="min-w-[180px] sm:flex-1 flex flex-col gap-3 sm:pl-3 pt-2">
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            <StatPair
              label="Last Service Date"
              value={lastServiceDate || "Never Serviced"}
            />
            <StatPair
              label="Inspection Interval"
              value={`Every ${asset.service_interval_months || 6} Months`}
            />
            <StatPair
              label="Client / Contract"
              value={asset.customer_name || "N/A"}
            />
            <StatPair
              label="Survey Started"
              value={surveyStarted || "New Session"}
            />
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
