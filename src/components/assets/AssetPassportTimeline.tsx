import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAssetSurveyHistory } from "@/services/assets";
import { listParts, listPartVersions } from "@/services/parts";
import { api, extractResults } from "@/lib/api";
import { format, isValid } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Wrench,
  ClipboardCheck,
  AlertTriangle,
  PackageOpen,
  ChevronRight,
  RefreshCw,
  Package,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Returns formatted date string, or a fallback if the value is missing / invalid */
function safeFormat(
  value: string | null | undefined,
  fmt: string,
  fallback = "Unknown date",
): string {
  if (!value) return fallback;
  const d = new Date(value);
  return isValid(d) ? format(d, fmt) : fallback;
}

interface TimelineEvent {
  id: string;
  date: string;
  type:
    | "installation"
    | "survey"
    | "defect"
    | "work_order"
    | "spec_change"
    | "materials_summary";
  title: string;
  description?: string;
  status?: string;
  severity?: string;
  linkTo?: string;
  materialsCount?: number;
}

const typeConfig: Record<
  TimelineEvent["type"],
  { icon: typeof Wrench; color: string; label: string }
> = {
  installation: {
    icon: PackageOpen,
    color: "bg-primary",
    label: "Installation",
  },
  materials_summary: {
    icon: Package,
    color: "bg-emerald-500",
    label: "Materials",
  },
  survey: { icon: ClipboardCheck, color: "bg-blue-500", label: "Survey" },
  defect: { icon: AlertTriangle, color: "bg-amber-500", label: "Defect" },
  work_order: { icon: Wrench, color: "bg-purple-500", label: "Work Order" },
  spec_change: {
    icon: RefreshCw,
    color: "bg-orange-500",
    label: "Spec Update",
  },
};

const severityBadge = (severity: string) => {
  const map: Record<string, "destructive" | "default" | "secondary"> = {
    critical: "destructive",
    major: "default",
    minor: "secondary",
  };
  return map[severity] || "secondary";
};

const getRelevantPartCategories = (assetType: string): string[] => {
  const mapping: Record<string, string[]> = {
    fire_door: [
      "door_closer",
      "hinge",
      "seal",
      "glass_panel",
      "frame",
      "ironmongery",
    ],
    fire_damper: ["other"],
    fire_shutter: ["other"],
    aov_smoke_vent: ["other"],
    fire_curtain: ["other"],
    dry_riser: ["other"],
    emergency_lighting: ["other"],
  };
  return mapping[assetType] || Object.values(mapping).flat();
};

const categoryLabel = (cat: string) =>
  cat?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const AssetPassportTimeline = ({
  assetId,
  asset,
}: {
  assetId: string;
  asset: any;
}) => {
  const navigate = useNavigate();
  const [materialsOpen, setMaterialsOpen] = useState(false);

  const { data: surveys } = useQuery({
    queryKey: ["asset-passport-surveys", assetId],
    queryFn: () => getAssetSurveyHistory(assetId),
  });

  const { data: defects } = useQuery({
    queryKey: ["asset-passport-defects", assetId],
    queryFn: async () => {
      const surveyIds = (surveys || []).map((s: any) => s?.id).join(",");
      const res = await api.get("/api/survey-defects/", {
        survey_id__in: surveyIds,
      });
      return extractResults(res);
    },
    enabled: !!surveys && surveys.length > 0,
  });

  const { data: workOrders } = useQuery({
    queryKey: ["asset-passport-work-orders", assetId],
    queryFn: async () => {
      const res = await api.get("/api/work-orders/", { asset_id: assetId });
      return extractResults(res);
    },
  });

  // Query asset-specific linked parts first
  const { data: linkedParts } = useQuery({
    queryKey: ["asset-passport-linked-parts", assetId],
    queryFn: async () => {
      const res = await api.get<{ data: any[] }>(
        `/api/assets/${assetId}/parts/`,
      );
      return res.data || (res as any);
    },
  });

  const hasLinkedParts = linkedParts && linkedParts?.length > 0;

  // Fallback: category-based parts if no specific links exist
  const relevantCategories = getRelevantPartCategories(asset?.asset_type || "");
  const { data: categoryParts } = useQuery({
    queryKey: ["asset-passport-materials", relevantCategories],
    queryFn: () => listParts({ category__in: relevantCategories?.join(",") }),
    enabled: !hasLinkedParts,
  });

  // Use linked parts if available, otherwise fall back to category-based
  const materials = hasLinkedParts
    ? linkedParts
        ?.map((lp: any) => lp?.parts_library || lp?.part || lp)
        .filter(Boolean)
    : categoryParts;

  const { data: specChanges } = useQuery({
    queryKey: [
      "asset-passport-spec-changes",
      materials?.map((m: any) => m?.id),
    ],
    queryFn: async () => {
      const partIds = (materials || [])?.map((m: any) => m?.id);
      const allVersions: any[] = [];
      for (const partId of partIds) {
        try {
          const versions = await listPartVersions(partId);
          allVersions.push(
            ...versions.map((v: any) => ({ ...v, part_id: partId })),
          );
        } catch {}
      }
      return allVersions.sort(
        (a: any, b: any) =>
          new Date(b?.effective_date || b?.created_at).getTime() -
          new Date(a?.effective_date || a?.created_at).getTime(),
      );
    },
    enabled: !!materials && materials.length > 0,
  });

  const isLoading = !surveys && !workOrders;

  // Build timeline events
  const events: TimelineEvent[] = [];
  const hasMaterials = materials && materials?.length > 0;

  const isExisting =
    asset?.origin === "existing" ||
    (!asset?.origin && !asset?.installation_date);
  const isNewInstall = asset?.origin === "new_installation";

  if (isNewInstall && asset?.installation_date) {
    // New installation — show "Asset Installed"
    events?.push({
      id: "installation",
      date: asset?.installation_date,
      type: "installation",
      title: "Asset Installed",
      description: [
        asset?.manufacturer && `Manufacturer: ${asset?.manufacturer}`,
        asset?.model && `Model: ${asset?.model}`,
        asset?.certification_number && `Cert: ${asset?.certification_number}`,
      ]
        .filter(Boolean)
        .join(" • "),
      materialsCount: materials?.length || 0,
    });
  } else {
    // Existing asset or no installation date — show "Asset Registered"
    const regDate =
      asset?.registered_at || asset?.created_at || new Date().toISOString();
    const desc = [
      "Pre-existing asset",
      asset?.installation_date &&
        `est. installed ${safeFormat(asset?.installation_date, "d MMM yyyy")}`,
      asset?.manufacturer && `Manufacturer: ${asset?.manufacturer}`,
    ]
      .filter(Boolean)
      .join(" • ");

    events?.push({
      id: "installation",
      date: regDate,
      type: isExisting ? "materials_summary" : "installation",
      title: isExisting ? "Asset Registered" : "Asset Installed",
      description: desc,
      materialsCount: materials?.length || 0,
    });
  }

  // Spec change events (kept as individual entries)
  specChanges?.forEach((sc: any) => {
    events?.push({
      id: `spec-${sc?.id}`,
      date: sc?.effective_date || sc?.created_at,
      type: "spec_change",
      title: `${sc?.parts_library?.part_name || "Part"} updated to ${sc?.version_label}`,
      description: sc?.change_summary || undefined,
      linkTo: `/parts/${sc?.part_id}`,
    });
  });

  surveys?.forEach((s) => {
    events?.push({
      id: `survey-${s?.id}`,
      date: s?.survey_date,
      type: "survey",
      title: "Inspection Survey",
      status: s?.status,
      linkTo: `/surveys/${s?.id}`,
    });
  });

  defects?.forEach((d: any) => {
    const lib = d.defect_library;
    events?.push({
      id: `defect-${d.id}`,
      date: d.created_at,
      type: "defect",
      title: lib?.defect_name || "Defect Found",
      description: lib?.component ? `Component: ${lib.component}` : undefined,
      severity: lib?.severity,
    });
  });

  workOrders?.forEach((wo) => {
    events?.push({
      id: `wo-${wo?.id}`,
      date: wo?.created_at,
      type: "work_order",
      title: wo?.description || "Work Order",
      status: wo?.status,
      description: wo?.estimated_cost
        ? `Est. £${Number(wo?.estimated_cost).toFixed(2)}`
        : undefined,
    });
  });

  // Filter out events with invalid dates before sorting to avoid crashes
  const validEvents = events?.filter(
    (e) => e.date && isValid(new Date(e.date)),
  );
  validEvents.sort(
    (a, b) => new Date(b?.date).getTime() - new Date(a?.date).getTime(),
  );
  // Replace events array contents with validated+sorted list
  events.length = 0;
  events?.push(...validEvents);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (events?.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <PackageOpen className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p>No lifecycle events recorded yet</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />

      <div className="space-y-1">
        {events?.map((event) => {
          const config = typeConfig[event?.type];
          const Icon = config?.icon;
          const isInstallOrMaterials =
            event?.type === "installation" ||
            event?.type === "materials_summary";
          const clickable = isInstallOrMaterials
            ? (event?.materialsCount || 0) > 0
            : !!event?.linkTo;

          return (
            <div
              key={event?.id}
              className={`relative flex items-start gap-4 pl-12 py-3 rounded-lg transition-colors ${
                clickable ? "cursor-pointer hover:bg-muted/50" : ""
              }`}
              onClick={() => {
                if (isInstallOrMaterials && (event?.materialsCount || 0) > 0) {
                  setMaterialsOpen(true);
                } else if (event?.linkTo) {
                  navigate(event?.linkTo);
                }
              }}
            >
              <div
                className={`absolute left-3.5 top-4 h-3 w-3 rounded-full ${config.color} ring-2 ring-background`}
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="font-medium text-sm">{event?.title}</span>
                  <Badge variant="outline" className="text-xs">
                    {config.label}
                  </Badge>
                  {event?.status && (
                    <Badge variant="secondary" className="text-xs capitalize">
                      {event?.status.split("_").join(" ")}
                    </Badge>
                  )}
                  {event?.severity && (
                    <Badge
                      variant={severityBadge(event?.severity)}
                      className="text-xs capitalize"
                    >
                      {event?.severity}
                    </Badge>
                  )}
                  {isInstallOrMaterials && (event?.materialsCount || 0) > 0 && (
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Package className="h-3 w-3" />
                      {event?.materialsCount} component
                      {event?.materialsCount !== 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground">
                    {safeFormat(event?.date, "d MMM yyyy, h:mm a")}
                  </span>
                  {event?.description && (
                    <span className="text-xs text-muted-foreground">
                      • {event?.description}
                    </span>
                  )}
                </div>
              </div>

              {clickable && (
                <ChevronRight className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Materials Dialog */}
      <Dialog open={materialsOpen} onOpenChange={setMaterialsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Installed Components</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {materials?.map((m) => (
              <div
                key={m?.id}
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => {
                  setMaterialsOpen(false);
                  navigate(`/parts/${m?.id}`);
                }}
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{m?.part_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      categoryLabel(m?.category),
                      m?.manufacturer,
                      m?.current_version &&
                        `v${m?.current_version.replace(/^v/i, "")}`,
                      m?.fire_rating,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </div>
            ))}
            {(!materials || materials?.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No components found
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
