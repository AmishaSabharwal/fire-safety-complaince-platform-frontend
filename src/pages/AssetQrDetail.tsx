import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  CalendarCheck,
  ClipboardCheck,
  FileWarning,
  Layers,
  Loader2,
  Map,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-lg">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <FileWarning className="h-10 w-10 text-muted-foreground" />
            <h1 className="text-xl font-semibold">Asset QR not found</h1>
            <p className="text-sm text-muted-foreground">
              This QR code could not be loaded. Please check the asset record or
              try again later.
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  const warrantyActive =
    !!data.warranty.expiry && new Date(data.warranty.expiry) >= new Date();

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <Card>
          <CardHeader>
            <div className="space-y-3">
              <Badge variant="secondary" className="w-fit">
                {data.asset.reference}
              </Badge>
              <div>
                <h1 className="text-2xl font-bold text-slate-950">
                  {data.asset.name || getAssetTypeLabel(data.asset.type || "")}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Asset QR Detail
                </p>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-5 w-5 text-primary" />
              Location
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <Detail label="Company" value={data.company.name} />
            <Detail label="Building" value={data.building.name} />
            <Detail label="Building Address" value={data.building.address} />
            <Detail
              label="Floor"
              value={`${data.floor.name || "Not set"}${
                data.floor.number !== null && data.floor.number !== undefined
                  ? ` (Floor ${data.floor.number})`
                  : ""
              }`}
            />
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Compliance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">
                {formatStatus(data.compliance.status)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="h-5 w-5 text-primary" />
                Survey
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Detail label="Total Surveys" value={String(data.survey.total)} />
              <Detail
                label="Latest Survey"
                value={
                  data.survey.latest_status
                    ? `${formatStatus(data.survey.latest_status)} on ${formatQrDate(
                        data.survey.latest_date,
                      )}`
                    : "No surveys"
                }
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarCheck className="h-5 w-5 text-primary" />
              Warranty
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <span className="font-semibold">
              {formatQrDate(data.warranty.expiry)}
            </span>
            {data.warranty.expiry && (
              <Badge variant={warrantyActive ? "secondary" : "outline"}>
                {warrantyActive ? "Warranty Active" : "Warranty Expired"}
              </Badge>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Map className="h-5 w-5 text-primary" />
              Floor Map
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.floor.map_url ? (
              <div className="overflow-hidden rounded-lg border bg-white">
                <img
                  src={data.floor.map_url}
                  alt={`${data.floor.name || "Floor"} map`}
                  className="max-h-[420px] w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border bg-slate-50 p-4 text-sm text-muted-foreground">
                <Layers className="h-4 w-4" />
                No floor map uploaded for this floor.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium text-slate-950">{value || "Not set"}</p>
    </div>
  );
}

export default AssetQrDetail;
