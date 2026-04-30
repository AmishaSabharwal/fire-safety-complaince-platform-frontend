import { useMemo, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { getAssetTypeIcon, getAssetTypeLabel } from "@/lib/assetTypes";
import type { AssetDetail } from "@/services/assets";
import { Calendar, ChevronDown, Clock, ExternalLink, Users, Building2 } from "lucide-react";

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

function InfoTile({
  icon,
  label,
  value,
  valueClassName,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2 shadow-sm">
      <div className="h-9 w-9 rounded-md bg-muted/50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className={cn("text-xs font-semibold text-foreground truncate", valueClassName)}>{value}</p>
      </div>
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
  const navigate = useNavigate();
  const showViewDetails = false;

  const statusMeta = useMemo(() => getStatusStyles(asset?.compliance_status), [asset?.compliance_status]);
  const lastServiceDate = formatDate(asset?.last_service_date);
  const surveyStarted = formatDate(surveyStartedAt);
  const AssetIcon = useMemo(() => getAssetTypeIcon(asset.asset_type), [asset.asset_type]);
  const assetTypeLabel = useMemo(() => getAssetTypeLabel(asset.asset_type), [asset.asset_type]);
  const isNotInspected = useMemo(() => {
    const normalized = (asset?.compliance_status || "").toLowerCase();
    return normalized === "not_inspected" || normalized === "not inspected";
  }, [asset?.compliance_status]);

  return (
    <div className="rounded-xl border bg-gradient-to-b from-sky-50/60 to-background p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3 pr-10">
        <div className="flex gap-3 min-w-0">
          <div className="h-12 w-12 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AssetIcon className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Asset ID</p>

            <div className="flex items-center flex-wrap min-w-0 gap-x-3 gap-y-2">
              <h2 className="text-lg font-semibold text-foreground leading-none truncate">{asset.asset_reference}</h2>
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

            <div className="flex items-center flex-wrap mt-1 gap-x-3 gap-y-2">
              <span className="text-sm font-medium text-foreground">{assetTypeLabel}</span>
              {asset?.fire_rating && (
                <span className="text-sm font-medium text-foreground">{asset.fire_rating}</span>
              )}
            </div>

            <div className="h-2" />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {stats.fails > 0 && (
              <Badge variant="destructive" className="text-[10px]">
                {stats.fails} fail{stats.fails !== 1 ? "s" : ""}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {stats.checked}/{stats.total}
            </span>
          </div>

          {showViewDetails && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  View Details
                  <ChevronDown className="h-4 w-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate(`/assets/${asset.id}`)}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Asset Details
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 mt-3 sm:grid-cols-2 lg:grid-cols-4">
        <InfoTile
          icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
          label="Last Service Date"
          value={lastServiceDate || "Never Serviced"}
        />
        <InfoTile
          icon={<Clock className="h-4 w-4 text-muted-foreground" />}
          label="Inspection Interval"
          value={`Every ${asset.service_interval_months || 6} Months`}
        />
        <InfoTile
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          label="Client / Contract"
          value={asset.customer_name || "N/A"}
        />
        <InfoTile
          icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
          label="Survey Started"
          value={surveyStarted || "New Session"}
          valueClassName={surveyStarted ? "text-foreground" : "text-primary"}
        />
      </div>
    </div>
  );
}
