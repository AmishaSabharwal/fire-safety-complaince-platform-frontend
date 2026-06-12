import type { ReactNode } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileWarning,
  Flame,
  KeyRound,
  Layers,
  Loader2,
  Map,
  MapPin,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAssetQrDetail } from "@/services/assets";
import { getAssetTypeLabel } from "@/lib/assetTypes";

function formatQrDate(value?: string | null) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(value?: string | null) {
  if (!value) return "Not set";
  return value
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const AssetQrDetail = () => {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ["asset-qr-detail", id],
    queryFn: () => getAssetQrDetail(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Loader2 className="h-8 w-8 animate-spin text-slate-500" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-lg rounded-lg">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <FileWarning className="h-10 w-10 text-slate-500" />
            <h1 className="text-xl font-semibold text-slate-950">
              Asset QR not found
            </h1>
            <p className="text-sm text-slate-500">
              This QR code could not be loaded. Please check the asset record or
              try again later.
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  const assetName =
    data.asset.name || getAssetTypeLabel(data.asset.type || "") || "Asset";
  const floorLabel = `${data.floor.name || "Floor not set"}${
    data.floor.number !== null && data.floor.number !== undefined
      ? ` (Floor ${data.floor.number})`
      : ""
  }`;
  const warrantyActive =
    !!data.warranty.expiry && new Date(data.warranty.expiry) >= new Date();
  const latestSurvey = data.survey.latest_status
    ? `${formatStatus(data.survey.latest_status)} on ${formatQrDate(
        data.survey.latest_date,
      )}`
    : "No surveys yet";

  return (
    <main className="min-h-screen bg-slate-50 p-3 text-slate-950 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <Card className="rounded-lg border-slate-200 shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-slate-500">
                  {data.asset.image_url ? (
                    <img
                      src={data.asset.image_url}
                      alt={assetName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Flame className="h-7 w-7" />
                  )}
                </span>
                <div className="min-w-0">
                  <h1 className="break-words text-2xl font-bold tracking-normal sm:text-3xl">
                    {assetName}
                  </h1>
                  <p className="mt-1 text-sm font-medium text-slate-500">
                    Asset QR Detail
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <StatusChip
                      tone="green"
                      icon={<ShieldCheck className="h-3.5 w-3.5" />}
                    >
                      {warrantyActive ? "Warranty Active" : "Warranty Expired"}
                    </StatusChip>
                    <StatusChip
                      tone="orange"
                      icon={<ShieldCheck className="h-3.5 w-3.5" />}
                    >
                      {formatStatus(data.compliance.status)}
                    </StatusChip>
                    <StatusChip
                      tone="blue"
                      icon={<ClipboardCheck className="h-3.5 w-3.5" />}
                    >
                      {data.survey.total} Surveys
                    </StatusChip>
                  </div>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                className="w-fit gap-2 rounded-lg bg-slate-100 text-slate-900"
                onClick={() =>
                  navigator.clipboard?.writeText(data.asset.reference || "")
                }
              >
                {data.asset.reference}
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard
            tone="orange"
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Compliance"
            value={formatStatus(data.compliance.status)}
            caption="Inspection pending"
          />
          <SummaryCard
            tone="blue"
            icon={<ClipboardCheck className="h-5 w-5" />}
            title="Surveys"
            value={data.survey.total}
            caption="Total Surveys"
          />
          <SummaryCard
            tone="green"
            icon={<Calendar className="h-5 w-5" />}
            title="Warranty"
            value={formatQrDate(data.warranty.expiry)}
            caption={warrantyActive ? "Active" : "Expired"}
          />
        </div>

        <Card className="rounded-lg border-slate-200 shadow-sm">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-5 w-5" />
              Location
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="border-t pt-4">
              <div className="grid gap-x-16 gap-y-4 text-sm sm:grid-cols-2">
                <Detail label="Company" value={data.company.name} />
                <Detail label="Building" value={data.building.name} />
                <Detail label="Address" value={data.building.address} />
                <Detail label="Floor" value={floorLabel} />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="rounded-lg border-slate-200 shadow-sm">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Map className="h-5 w-5" />
                Floor Map
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {data.floor.map_url ? (
                <div className="overflow-hidden rounded-lg border bg-white">
                  <img
                    src={data.floor.map_url}
                    alt={`${data.floor.name || "Floor"} map`}
                    className="h-72 w-full object-contain"
                  />
                  <div className="flex items-center justify-between border-t bg-slate-50 px-4 py-3 text-sm font-semibold">
                    <span>{floorLabel}</span>
                    <a
                      href={data.floor.map_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600"
                    >
                      View Full Size
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex h-72 items-center justify-center gap-2 rounded-lg border bg-slate-50 p-4 text-sm font-medium text-slate-500">
                  <Layers className="h-4 w-4" />
                  No floor map uploaded for this floor.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-lg border-slate-200 shadow-sm">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Recent Activity
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="border-t pt-4">
                <ActivityItem
                  tone="blue"
                  icon={<ClipboardCheck className="h-4 w-4" />}
                  title="Survey Created"
                  detail={latestSurvey}
                />
                <ActivityItem
                  tone="orange"
                  icon={<KeyRound className="h-4 w-4" />}
                  title="Work Order Generated"
                  detail="No work orders yet"
                />
                <ActivityItem
                  tone="green"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  title="Inspection Completed"
                  detail={
                    data.survey.latest_status
                      ? formatQrDate(data.survey.latest_date)
                      : "No inspections yet"
                  }
                />
                <ActivityItem
                  tone="slate"
                  icon={<Building2 className="h-4 w-4" />}
                  title="Asset Added"
                  detail="Asset registered in system"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
};

function StatusChip({
  children,
  icon,
  tone,
}: {
  children: ReactNode;
  icon: ReactNode;
  tone: "green" | "orange" | "blue";
}) {
  const styles = {
    green: "border-emerald-100 bg-emerald-50 text-emerald-700",
    orange: "border-amber-100 bg-amber-50 text-amber-700",
    blue: "border-blue-100 bg-blue-50 text-blue-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles[tone]}`}
    >
      {icon}
      {children}
    </span>
  );
}

function SummaryCard({
  icon,
  title,
  value,
  caption,
  tone,
}: {
  icon: ReactNode;
  title: string;
  value: ReactNode;
  caption: string;
  tone: "green" | "orange" | "blue";
}) {
  const styles = {
    green: {
      card: "border-emerald-100 bg-emerald-50/50",
      icon: "bg-emerald-100 text-emerald-700",
    },
    orange: {
      card: "border-amber-100 bg-amber-50/50",
      icon: "bg-amber-100 text-amber-700",
    },
    blue: {
      card: "border-blue-100 bg-blue-50/50",
      icon: "bg-blue-100 text-blue-700",
    },
  };

  return (
    <Card className={`rounded-lg shadow-sm ${styles[tone].card}`}>
      <CardContent className="flex items-center gap-4 p-5">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${styles[tone].icon}`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-600">{title}</p>
          <p className="mt-1 break-words text-lg font-bold text-slate-950">
            {value}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">{caption}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-950">{value || "Not set"}</p>
    </div>
  );
}

function ActivityItem({
  icon,
  title,
  detail,
  tone,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  tone: "green" | "orange" | "blue" | "slate";
}) {
  const styles = {
    green: "bg-emerald-50 text-emerald-700",
    orange: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="flex items-start gap-3 py-3">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${styles[tone]}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-950">{title}</p>
        <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
          {detail}
        </p>
      </div>
      <span className="text-sm text-slate-400">-</span>
    </div>
  );
}

export default AssetQrDetail;
