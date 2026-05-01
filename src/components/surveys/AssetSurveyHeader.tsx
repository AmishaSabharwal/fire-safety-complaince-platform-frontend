import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getAssetTypeIcon, getAssetTypeLabel } from "@/lib/assetTypes";
import type { AssetDetail } from "@/services/assets";
import { Building2 } from "lucide-react";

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

function getStatusStyles(status?: string | null) {
  const normalized = (status || "").toLowerCase();
  if (normalized === "compliant") return { dot: "bg-emerald-500", label: "Compliant" };
  if (normalized === "non_compliant" || normalized === "non compliant") return { dot: "bg-red-500", label: "Non Compliant" };
  if (normalized === "requires_inspection" || normalized === "requires inspection") return { dot: "bg-amber-500", label: "Requires Inspection" };
  if (normalized === "work_in_progress" || normalized === "work in progress") return { dot: "bg-blue-500", label: "Work In Progress" };
  if (normalized === "not_inspected" || normalized === "not inspected") return { dot: "bg-slate-400", label: "Not Inspected" };
  return { dot: "bg-slate-400", label: status ? String(status).replace(/_/g, " ") : "Unknown" };
}

function StatPair({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold text-foreground truncate">{value}</p>
    </div>
  );
}

export function AssetSurveyHeader({
  asset,
  surveyStartedAt,
  primaryChecklistName,
  stats,
}: {
  asset: AssetDetail;
  surveyStartedAt?: string | null;
  primaryChecklistName?: string | null;
  stats: ChecklistStats;
}) {
  const statusMeta = useMemo(() => getStatusStyles(asset?.compliance_status), [asset?.compliance_status]);
  const lastServiceDate = formatDate(asset?.last_service_date);
  const surveyStarted = formatDate(surveyStartedAt);
  const AssetIcon = useMemo(() => getAssetTypeIcon(asset.asset_type), [asset.asset_type]);
  const assetTypeLabel = useMemo(() => getAssetTypeLabel(asset.asset_type), [asset.asset_type]);
  const isNotInspected = useMemo(() => {
    const normalized = (asset?.compliance_status || "").toLowerCase();
    return normalized === "not_inspected" || normalized === "not inspected";
  }, [asset?.compliance_status]);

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
    <div className="rounded-xl border bg-gradient-to-b from-sky-50/60 to-background p-3 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="flex gap-4 min-w-0 sm:flex-1">
          <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-muted/40 flex items-center justify-center shrink-0">
            {assetImageUrl ? (
              <img src={assetImageUrl} alt="Asset" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-red-500/10 text-red-600 dark:text-red-400">
                <AssetIcon className="h-8 w-8" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex flex-col justify-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Asset ID</p>
            <h2 className="text-xl font-semibold text-foreground leading-none truncate">{asset.asset_reference}</h2>

            <div className="mt-2 flex items-center flex-wrap gap-x-2 gap-y-2">
              <span className="text-sm font-medium text-foreground">{assetTypeLabel}</span>
              {asset?.fire_rating && <span className="text-sm font-medium text-foreground">{asset.fire_rating}</span>}
            </div>

            <div className="mt-2 flex items-center flex-wrap gap-2">
              <Badge
                variant="secondary"
                className={cn(
                  "bg-background border text-foreground/90 font-medium flex items-center gap-2 px-2.5 py-0.5 text-xs",
                  isNotInspected &&
                    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900",
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", isNotInspected ? "bg-emerald-600" : statusMeta.dot)} />
                {statusMeta.label}
              </Badge>

              {asset?.building_name && (
                <Badge
                  variant="secondary"
                  className="bg-background border text-foreground/90 font-medium flex items-center gap-1.5 px-2.5 py-0.5 text-xs"
                >
                  <Building2 className="h-3 w-3" />
                  {asset.building_name}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="hidden sm:block w-px bg-border self-stretch" />

        <div className="sm:w-[320px] flex flex-col justify-center gap-3">
          <div className="flex items-center justify-between">
            {stats.fails > 0 ? (
              <Badge variant="destructive" className="text-[10px]">
                {stats.fails} fail{stats.fails !== 1 ? "s" : ""}
              </Badge>
            ) : (
              <span />
            )}
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {stats.checked}/{stats.total}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            <StatPair label="Last Service Date" value={lastServiceDate || "Never Serviced"} />
            <StatPair label="Inspection Interval" value={`Every ${asset.service_interval_months || 6} Months`} />
            <StatPair label="Client / Contract" value={asset.customer_name || "N/A"} />
            <StatPair label="Survey Started" value={surveyStarted || "New Session"} />
          </div>
        </div>
      </div>

    </div>
  );
}
