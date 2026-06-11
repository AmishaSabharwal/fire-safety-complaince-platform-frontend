import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ClipboardCheck,
  History,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  MapPin,
  Plus,
  Printer,
  QrCode,
  ScrollText,
  UserRound,
} from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { AssetPassportTimeline } from "@/components/assets/AssetPassportTimeline";
import { ImagePreviewDialog } from "@/components/common/ImagePreviewDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getAssetQrUrl } from "@/lib/assetQr";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import { getAsset, getAssetSurveyHistory } from "@/services/assets";

const statusStyles: Record<string, { dot: string; label: string }> = {
  compliant: { dot: "bg-black", label: "Compliant" },
  non_compliant: { dot: "bg-black", label: "Non Compliant" },
  requires_inspection: { dot: "bg-black", label: "Requires Inspection" },
  work_in_progress: { dot: "bg-black", label: "Work In Progress" },
  not_inspected: { dot: "bg-black", label: "Not Inspected" },
};

const detailCardClass = "h-full rounded-lg border-slate-200 shadow-sm";
const topDetailCardClass = `${detailCardClass} lg:min-h-[176px]`;
const bottomDetailCardClass = `${detailCardClass} flex flex-col lg:h-[260px]`;
const detailHeaderClass = "p-4 pb-3";
const detailContentClass = "px-4 pb-4 pt-0";

const surveyStatusBadge = (status: string) => {
  const variants: Record<
    string,
    "default" | "secondary" | "destructive" | "outline"
  > = {
    draft: "secondary",
    in_progress: "outline",
    submitted: "default",
    under_review: "default",
    approved: "default",
    rejected: "destructive",
  };
  return variants[status] || "secondary";
};

function formatAssetDate(value?: string | null) {
  if (!value) return "Not set";
  return format(new Date(value), "dd MMM yyyy");
}

function getNestedAssetContext(asset: any) {
  const floor = asset?.floors ?? {
    id: asset?.floor,
    name: asset?.floor_name,
    floor_number: asset?.floor_number,
  };
  const building = asset?.floors?.buildings ?? {
    id: asset?.building_id,
    name: asset?.building_name,
    address: asset?.building_address,
  };
  const customer = asset?.floors?.buildings?.customers ?? {
    id: asset?.customer_id,
    name: asset?.customer_name,
  };

  return { floor, building, customer };
}

function getSurveyDate(survey: any) {
  return (
    survey?.survey_date || survey?.created_at || survey?.updated_at || null
  );
}

const AssetDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);

  const { data: asset, isLoading } = useQuery({
    queryKey: ["asset", id],
    queryFn: () => getAsset(id!),
    enabled: !!id,
  });

  const { data: surveys, isLoading: surveysLoading } = useQuery({
    queryKey: ["asset-surveys", id],
    queryFn: () => getAssetSurveyHistory(id!),
    enabled: !!id,
  });

  const surveyStats = useMemo(() => {
    const list = surveys || [];
    const passed = list.filter((survey: any) =>
      ["approved", "submitted", "passed", "compliant"].includes(
        String(survey?.status || "").toLowerCase(),
      ),
    ).length;
    const inProgress = list.filter((survey: any) =>
      ["draft", "in_progress", "under_review"].includes(
        String(survey?.status || "").toLowerCase(),
      ),
    ).length;
    const latest = [...list]
      .filter((survey: any) => getSurveyDate(survey))
      .sort(
        (a: any, b: any) =>
          new Date(getSurveyDate(b)!).getTime() -
          new Date(getSurveyDate(a)!).getTime(),
      )[0];

    return {
      total: asset?.survey_count ?? list.length,
      passed,
      inProgress,
      latest,
    };
  }, [asset?.survey_count, surveys]);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-black" />
        </div>
      </AppLayout>
    );
  }

  if (!asset) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-black">Asset not found</p>
          <Button variant="link" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </AppLayout>
    );
  }

  const { floor, building, customer } = getNestedAssetContext(asset);
  const status = statusStyles[asset.compliance_status] || {
    dot: "bg-black",
    label: asset.compliance_status?.split("_").join(" ") || "Unknown",
  };
  const assetName =
    asset.name || asset.label || getAssetTypeLabel(asset.asset_type);
  const warrantyActive =
    !!asset.warranty_expiry && new Date(asset.warranty_expiry) >= new Date();
  const qrValue = getAssetQrUrl(id!);

  const handlePrintQr = () => {
    const svg = document.querySelector("#asset-detail-qr svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const win = window.open("", "_blank");
    if (!win) return;

    win.document.write(`
      <html>
        <head>
          <title>QR - ${asset.asset_reference}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              font-family: Arial, sans-serif;
              color: #172033;
            }
            p { margin-top: 14px; font-size: 14px; font-weight: 600; }
          </style>
        </head>
        <body>${svgData}<p>${asset.asset_reference}</p><script>window.print();</script></body>
      </html>
    `);
    win.document.close();
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-[1480px] space-y-4 pb-10 text-black">
        <button
          type="button"
          className="inline-flex items-center gap-2 text-sm font-semibold text-black hover:text-black"
          onClick={() => navigate("/assets")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assets
        </button>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {asset.image_url ? (
              <button
                type="button"
                className="flex h-24 w-24 shrink-0 cursor-zoom-in items-center justify-center overflow-hidden rounded-[18px] border bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                onClick={() => setImagePreviewOpen(true)}
                aria-label={`View ${assetName} image`}
              >
                <img
                  src={asset.image_url}
                  alt={assetName}
                  className="h-full w-full object-cover"
                />
              </button>
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[18px] border bg-white shadow-sm">
                <ImageIcon className="h-12 w-12 text-black" />
              </div>
            )}

            <div className="min-w-0 space-y-2">
              <Badge
                variant="secondary"
                className="rounded-full bg-slate-100 px-3 py-1 text-black"
              >
                {asset.asset_reference}
              </Badge>
              <h1 className="break-words text-3xl font-bold tracking-normal text-black">
                {assetName}
              </h1>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant="outline"
                  className="gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold"
                >
                  <span className={`h-3 w-3 rounded-full ${status.dot}`} />
                  {status.label}
                </Badge>
                <Badge
                  variant="outline"
                  className="gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold"
                >
                  <Layers className="h-4 w-4 text-black" />
                  {floor?.name || "Floor not set"}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="grid items-stretch gap-4 lg:grid-cols-3">
          <Card className={topDetailCardClass}>
            <CardHeader className={detailHeaderClass}>
              <CardTitle className="flex items-center gap-3 text-base">
                <SectionIcon>
                  <Info className="h-5 w-5" />
                </SectionIcon>
                Asset Information
              </CardTitle>
            </CardHeader>
            <CardContent className={detailContentClass}>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-black">
                    Asset Type
                  </p>
                  <p className="mt-2 font-semibold text-black">
                    {getAssetTypeLabel(asset.asset_type)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-black">
                    Service Interval
                  </p>
                  <p className="mt-2 font-semibold text-black">
                    {asset.service_interval_months
                      ? `${asset.service_interval_months} months`
                      : "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-black">
                    Asset Code
                  </p>
                  <p className="mt-2 font-semibold text-black">
                    {asset.asset_reference}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-black">
                    Warranty Expiry
                  </p>
                  <p
                    className="mt-2 font-semibold text-black"
                  >
                    {formatAssetDate(asset.warranty_expiry)}
                  </p>
                  {asset.warranty_expiry && (
                    <Badge
                      variant="secondary"
                      className="mt-2 rounded-md bg-slate-100 text-black"
                    >
                      {warrantyActive ? "Warranty Active" : "Warranty Expired"}
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={topDetailCardClass}>
            <CardHeader className={detailHeaderClass}>
              <CardTitle className="flex items-center gap-3 text-base">
                <SectionIcon>
                  <Calendar className="h-5 w-5" />
                </SectionIcon>
                Service Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className={`${detailContentClass} space-y-4`}>
              <TimelineItem
                color="bg-black"
                label="Installation Date"
                value={formatAssetDate(asset.installation_date)}
              />
              <TimelineItem
                color="bg-black"
                label="Last Service"
                value={formatAssetDate(asset.last_service_date)}
              />
              <TimelineItem
                color="bg-black"
                label="Next Inspection"
                value={formatAssetDate(asset.next_inspection_due)}
                ring
              />
            </CardContent>
          </Card>

          <Card className={topDetailCardClass}>
            <CardHeader className={detailHeaderClass}>
              <CardTitle className="flex items-center gap-3 text-base">
                <SectionIcon>
                  <MapPin className="h-5 w-5" />
                </SectionIcon>
                Location
              </CardTitle>
            </CardHeader>
            <CardContent
              className={`${detailContentClass} space-y-4 text-sm font-semibold text-black`}
            >
              <LocationRow
                icon={<UserRound className="h-4 w-4" />}
                value={customer?.name || "Customer not set"}
                onClick={
                  customer?.id
                    ? () => navigate(`/customers/${customer.id}`)
                    : undefined
                }
              />
              <LocationRow
                icon={<Building2 className="h-4 w-4" />}
                value={building?.name || "Building not set"}
                hint={building?.address}
                onClick={
                  building?.id
                    ? () => navigate(`/buildings/${building.id}`)
                    : undefined
                }
              />
              <LocationRow
                icon={<Layers className="h-4 w-4" />}
                value={`${floor?.name || "Floor not set"}${
                  floor?.floor_number !== undefined &&
                  floor?.floor_number !== null
                    ? ` (Floor ${floor.floor_number})`
                    : ""
                }`}
                onClick={
                  floor?.id ? () => navigate(`/floors/${floor.id}`) : undefined
                }
              />
            </CardContent>
          </Card>
        </div>

        <div className="grid items-stretch gap-4 lg:grid-cols-[0.75fr_1fr]">
          <Card className={bottomDetailCardClass}>
            <CardHeader className={detailHeaderClass}>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-3 text-base">
                  <SectionIcon>
                    <QrCode className="h-5 w-5" />
                  </SectionIcon>
                  QR Code
                </CardTitle>
                <Button
                  variant="outline"
                  className="h-10 gap-2"
                  onClick={handlePrintQr}
                >
                  <Printer className="h-4 w-4" />
                  Print QR
                </Button>
              </div>
            </CardHeader>
            <CardContent
              className={`${detailContentClass} flex min-h-0 flex-1 flex-col items-center justify-center gap-1`}
            >
              <p className="text-sm font-semibold text-black">
                {asset.asset_reference}
              </p>
              <div
                id="asset-detail-qr"
                className="rounded-lg border bg-white p-2"
              >
                <QRCodeSVG value={qrValue} size={128} level="M" />
              </div>
            </CardContent>
          </Card>

          <Card className={bottomDetailCardClass}>
            <CardHeader className={detailHeaderClass}>
              <CardTitle className="flex items-center gap-3 text-base">
                <SectionIcon>
                  <ClipboardCheck className="h-5 w-5" />
                </SectionIcon>
                Inspection Overview
              </CardTitle>
            </CardHeader>
            <CardContent className={`${detailContentClass} flex-1`}>
              <div className="grid h-full grid-cols-2 grid-rows-2 gap-3">
                <MetricCard label="Total Surveys" value={surveyStats.total} />
                <MetricCard
                  label="Passed"
                  value={surveyStats.passed}
                />
                <MetricCard
                  label="In Progress"
                  value={surveyStats.inProgress}
                />
                <MetricCard
                  label="Last Survey"
                  value={
                    surveyStats.latest
                      ? formatDistanceToNow(
                          new Date(getSurveyDate(surveyStats.latest)!),
                          { addSuffix: true },
                        )
                      : "No surveys"
                  }
                  valueClassName="text-base"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="passport" className="w-full">
          <TabsList>
            <TabsTrigger value="passport" className="gap-2">
              <ScrollText className="h-4 w-4" />
              Asset Passport
            </TabsTrigger>
            <TabsTrigger value="surveys" className="gap-2">
              <History className="h-4 w-4" />
              Survey History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="passport">
            <Card className={detailCardClass}>
              <CardHeader className={detailHeaderClass}>
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <ScrollText className="h-4 w-4" />
                  Golden Thread Lifecycle
                </CardTitle>
                <CardDescription>
                  Complete audit trail: installation, inspections, defects,
                  remediation
                </CardDescription>
              </CardHeader>
              <CardContent className={detailContentClass}>
                <AssetPassportTimeline assetId={id!} asset={asset} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="surveys">
            <Card className={detailCardClass}>
              <CardHeader className={detailHeaderClass}>
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <History className="h-4 w-4" />
                  Survey History
                </CardTitle>
                <CardDescription>
                  All inspections for this asset
                </CardDescription>
              </CardHeader>
              <CardContent className={detailContentClass}>
                {surveysLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-black" />
                  </div>
                ) : (surveys?.length || 0) === 0 ? (
                  <div className="py-8 text-center">
                    <ClipboardCheck className="mx-auto mb-3 h-12 w-12 text-black" />
                    <p className="mb-4 text-black">No surveys yet</p>
                    <Button onClick={() => navigate("/surveys")}>
                      <Plus className="mr-2 h-4 w-4" />
                      Start First Survey
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {surveys?.map((survey: any) => (
                      <div
                        key={survey.id}
                        className="flex cursor-pointer items-center justify-between rounded-lg border p-4 hover:bg-muted/50"
                        onClick={() => navigate(`/surveys/${survey.id}`)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-black" />
                              <span className="font-medium">
                                {getSurveyDate(survey)
                                  ? format(
                                      new Date(getSurveyDate(survey)),
                                      "d MMM yyyy",
                                    )
                                  : "Date not set"}
                              </span>
                              <Badge variant={surveyStatusBadge(survey.status)}>
                                {String(survey.status || "")
                                  .split("_")
                                  .join(" ")}
                              </Badge>
                            </div>
                            {survey.created_at && (
                              <p className="mt-1 text-sm text-black">
                                {format(new Date(survey.created_at), "h:mm a")}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowLeft className="h-4 w-4 rotate-180 text-black" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <ImagePreviewDialog
          open={imagePreviewOpen}
          onOpenChange={setImagePreviewOpen}
          imageUrl={asset.image_url}
          title={assetName}
          alt={assetName}
          imageClassName="max-h-[75vh] max-w-full object-contain"
        />
      </div>
    </AppLayout>
  );
};

function SectionIcon({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-black">
      {children}
    </span>
  );
}

function TimelineItem({
  color,
  label,
  value,
  ring,
}: {
  color: string;
  label: string;
  value: string;
  ring?: boolean;
}) {
  return (
    <div className="flex items-start gap-4">
      <span
        className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full ${color} ${
          ring ? "ring-4 ring-slate-200" : ""
        }`}
      />
      <div>
        <p className="text-xs font-semibold text-black">{label}</p>
        <p className="mt-1 text-sm font-semibold text-black">{value}</p>
      </div>
    </div>
  );
}

function LocationRow({
  icon,
  value,
  hint,
  onClick,
}: {
  icon: ReactNode;
  value: string;
  hint?: string | null;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-4 text-left text-black disabled:cursor-default"
      onClick={onClick}
      disabled={!onClick}
    >
      <span className="text-black">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate">{value}</span>
        {hint ? (
          <span className="mt-1 block truncate text-xs font-medium text-black">
            {hint}
          </span>
        ) : null}
      </span>
    </button>
  );
}

function MetricCard({
  label,
  value,
  valueClassName = "",
}: {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex h-full flex-col justify-center rounded-lg border bg-white p-3">
      <p className="text-xs font-semibold text-black">{label}</p>
      <p
        className={`mt-2 min-h-6 break-words text-xl font-bold text-black ${valueClassName}`}
      >
        {value}
      </p>
    </div>
  );
}

export default AssetDetail;
