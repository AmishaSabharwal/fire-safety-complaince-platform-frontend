import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getBuilding, type BuildingDetail } from "@/services/buildings";
import { getAsset, getAssetSurveyHistory } from "@/services/assets";
import { listBuildingSurveys, type BuildingSurvey } from "@/services/surveys";
import { listQuotations, type Quotation } from "@/services/quotations";
import { listWorkOrders, type WorkOrder } from "@/services/workOrders";
import { ExternalLink, X, Building2 } from "lucide-react";

function safeString(value: unknown) {
  if (value == null) return null;
  const str = String(value).trim();
  return str.length ? str : null;
}

function latestByDate<T extends Record<string, any>>(
  items: T[],
  fields: string[],
) {
  if (!items.length) return null;
  const getTime = (item: T) => {
    for (const field of fields) {
      const raw = item?.[field];
      if (!raw) continue;
      const t = new Date(raw).getTime();
      if (!Number.isNaN(t)) return t;
    }
    return 0;
  };
  return [...items].sort((a, b) => getTime(b) - getTime(a))[0] || null;
}

const statusBadgeVariant = (status?: string) => {
  if (!status) return "secondary" as const;
  const s = status.toLowerCase();
  if (["completed", "approved", "accepted"].includes(s))
    return "default" as const;
  if (
    [
      "in_progress",
      "in-progress",
      "ongoing",
      "active",
      "open",
      "draft",
    ].includes(s)
  )
    return "secondary" as const;
  if (["rejected", "cancelled", "canceled", "failed"].includes(s))
    return "destructive" as const;
  return "outline" as const;
};

const DetailRow = ({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) => {
  const v = value == null ? null : String(value);
  if (!v) return null;
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right break-words">{v}</span>
    </div>
  );
};

export function DigitalTwinInfoCard({
  buildingId,
  selectedAssetId,
  onClearAsset,
  floorsCount,
  assetsCount,
}: {
  buildingId: string;
  selectedAssetId: string | null;
  onClearAsset: () => void;
  floorsCount: number;
  assetsCount: number;
}) {
  const navigate = useNavigate();

  const { data: building } = useQuery({
    queryKey: ["building", buildingId],
    queryFn: () => getBuilding(buildingId),
    enabled: !!buildingId,
  });

  const { data: buildingSurveys = [] } = useQuery({
    queryKey: ["building-surveys", buildingId],
    queryFn: () => listBuildingSurveys({ building: buildingId }),
    enabled: !!buildingId && !selectedAssetId,
  });

  const { data: quotations = [] } = useQuery({
    queryKey: ["building-quotations", buildingId],
    queryFn: () => listQuotations({ building: buildingId }),
    enabled: !!buildingId && !selectedAssetId,
  });

  const { data: workOrders = [] } = useQuery({
    queryKey: ["building-work-orders", buildingId],
    queryFn: () => listWorkOrders({ building: buildingId }),
    enabled: !!buildingId && !selectedAssetId,
  });

  const { data: asset } = useQuery({
    queryKey: ["asset", selectedAssetId],
    queryFn: () => getAsset(selectedAssetId!),
    enabled: !!selectedAssetId,
  });

  const { data: assetSurveys = [] } = useQuery({
    queryKey: ["asset-surveys", selectedAssetId],
    queryFn: () => getAssetSurveyHistory(selectedAssetId!),
    enabled: !!selectedAssetId,
  });

  const buildingAddress = useMemo(() => {
    const parts = [
      safeString(building?.address),
      safeString(building?.city),
      safeString(building?.postcode),
    ].filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  }, [building]);

  const latestSurvey = useMemo(
    () =>
      latestByDate<BuildingSurvey>(buildingSurveys, [
        "survey_date",
        "created_at",
      ]),
    [buildingSurveys],
  );
  const latestQuotation = useMemo(
    () => latestByDate<Quotation>(quotations, ["created_at", "updated_at"]),
    [quotations],
  );
  const latestWorkOrder = useMemo(
    () => latestByDate<WorkOrder>(workOrders, ["created_at", "updated_at"]),
    [workOrders],
  );

  const workOrderDefects = useMemo(
    () =>
      workOrders.reduce((sum, wo) => sum + (Number(wo.defect_count) || 0), 0),
    [workOrders],
  );

  const assetTotalDefects = useMemo(() => {
    return (assetSurveys || []).reduce(
      (sum: number, s: any) => sum + (Number(s?.defect_count) || 0),
      0,
    );
  }, [assetSurveys]);

  const assetLatestSurvey = useMemo(
    () => latestByDate<any>(assetSurveys || [], ["survey_date", "created_at"]),
    [assetSurveys],
  );

  if (selectedAssetId) {
    const qrValue =
      (asset as any)?.qr_code ||
      `${window.location.origin}/assets/${selectedAssetId}`;
    return (
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">Asset Details</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClearAsset}
              title="Clear selection"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-center rounded-lg border bg-white p-3">
            <QRCodeSVG value={qrValue} size={120} />
          </div>

          <div className="space-y-1">
            <DetailRow
              label="Asset Code"
              value={(asset as any)?.asset_reference || selectedAssetId}
            />
            <DetailRow
              label="Asset Type"
              value={
                safeString((asset as any)?.asset_type)?.replace(/_/g, " ") ||
                null
              }
            />
            {!!(asset as any)?.compliance_status && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="outline" className="capitalize">
                  {String((asset as any)?.compliance_status).replace(/_/g, " ")}
                </Badge>
              </div>
            )}
            <DetailRow
              label="Surveys"
              value={
                (asset as any)?.survey_count ?? (assetSurveys?.length || 0)
              }
            />
            <DetailRow
              label="Work Orders"
              value={(asset as any)?.work_order_count ?? null}
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Defects / Rectification
            </h4>
            <DetailRow
              label="Total defects (from surveys)"
              value={assetTotalDefects}
            />
            {assetLatestSurvey?.status && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Latest survey</span>
                <Badge
                  variant={statusBadgeVariant(assetLatestSurvey?.status)}
                  className="capitalize"
                >
                  {String(assetLatestSurvey?.status).replace(/_/g, " ")}
                </Badge>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              className="w-full"
              onClick={() => navigate(`/assets/${selectedAssetId}`)}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Open Asset
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const b = building as BuildingDetail | undefined;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Building2 className="h-4 w-4" />
          Building Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <DetailRow
            label="Customer"
            value={
              safeString(b?.customer_name) ||
              safeString((b as any)?.customers?.name)
            }
          />
          <DetailRow label="Address" value={buildingAddress} />
          <DetailRow
            label="Contact"
            value={safeString(b?.responsible_person_name)}
          />
          <DetailRow
            label="Phone"
            value={safeString(b?.responsible_person_phone)}
          />
        </div>

        <Separator />

        <div className="space-y-1">
          <DetailRow label="Floors" value={b?.total_floors ?? floorsCount} />
          <DetailRow label="Assets" value={b?.asset_count ?? assetsCount} />
        </div>

        <Separator />

        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Survey status</span>
            {latestSurvey?.status ? (
              <Badge
                variant={statusBadgeVariant(latestSurvey.status)}
                className="capitalize"
              >
                {String(latestSurvey.status).replace(/_/g, " ")}
              </Badge>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Quotation status</span>
            {latestQuotation?.status ? (
              <Badge
                variant={statusBadgeVariant(latestQuotation.status)}
                className="capitalize"
              >
                {String(latestQuotation.status).replace(/_/g, " ")}
              </Badge>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Work orders</span>
            <span className="font-medium">
              {(b?.work_order_count ?? workOrders.length) || 0}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">WO defects</span>
            <span className="font-medium">{workOrderDefects}</span>
          </div>
          {latestWorkOrder?.status && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Latest WO</span>
              <Badge
                variant={statusBadgeVariant(latestWorkOrder.status)}
                className="capitalize"
              >
                {String(latestWorkOrder.status).replace(/_/g, " ")}
              </Badge>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
