import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getAssetQrUrl } from "@/lib/assetQr";
import { getAssetTypeLabel, getAssetTypeIcon } from "@/lib/assetTypes";
import {
  ExternalLink,
  Printer,
  ClipboardList,
  MapPin,
  Calendar,
} from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

interface AssetSidePanelProps {
  asset: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  floorName?: string;
  buildingName?: string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  compliant: {
    label: "Compliant",
    className: "bg-status-compliant text-white",
  },
  non_compliant: {
    label: "Non-Compliant",
    className: "bg-status-non-compliant text-white",
  },
  requires_inspection: {
    label: "Requires Inspection",
    className: "bg-status-attention text-white",
  },
  work_in_progress: {
    label: "Work In Progress",
    className: "bg-status-in-progress text-white",
  },
  not_inspected: {
    label: "Not Inspected",
    className: "bg-status-not-inspected text-white",
  },
};

export const AssetSidePanel = ({
  asset,
  open,
  onOpenChange,
  floorName,
  buildingName,
}: AssetSidePanelProps) => {
  const navigate = useNavigate();
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  if (!asset) return null;

  const Icon = getAssetTypeIcon(asset?.asset_type);
  const status =
    statusConfig[asset?.compliance_status] || statusConfig.not_inspected;
  const qrValue = getAssetQrUrl(asset?.id);

  const handlePrintQR = () => {
    const printWindow = window.open("", "_blank", "width=400,height=500");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head><title>QR Label - ${asset?.asset_reference}</title>
          <style>
            body { font-family: system-ui, sans-serif; text-align: center; padding: 40px; }
            h2 { margin-bottom: 4px; }
            p { color: #666; margin: 4px 0; }
            svg { margin: 20px auto; }
          </style>
        </head>
        <body>
          <h2>${asset?.asset_reference}</h2>
          <p>${getAssetTypeLabel(asset?.asset_type)}${asset?.fire_rating ? ` • ${asset?.fire_rating}` : ""}</p>
          <div id="qr"></div>
          <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"><\/script>
          <script>
            QRCode.toCanvas(document.createElement('canvas'), '${qrValue}', { width: 200 }, function(err, canvas) {
              document.getElementById('qr').appendChild(canvas);
              setTimeout(function() { window.print(); window.close(); }, 500);
            });
          <\/script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[380px] sm:max-w-[380px] overflow-y-auto"
      >
        <SheetHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-full ${status.className}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <SheetTitle className="text-left">
                {asset?.asset_reference}
              </SheetTitle>
              <p className="text-sm text-muted-foreground">
                {getAssetTypeLabel(asset?.asset_type)}
              </p>
            </div>
          </div>
        </SheetHeader>

        <div className="space-y-5">
          {/* Status Badge */}
          <div>
            <Badge className={`${status.className} border-0`}>
              {status.label}
            </Badge>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <QRCodeSVG value={qrValue} size={120} />
            <Button variant="outline" size="sm" onClick={handlePrintQR}>
              <Printer className="mr-2 h-4 w-4" />
              Print QR Label
            </Button>
          </div>

          <Separator />

          {/* Details */}
          <div className="space-y-3">
            {asset?.fire_rating && (
              <DetailRow label="Fire Rating" value={asset?.fire_rating} />
            )}
            {asset?.manufacturer && (
              <DetailRow label="Manufacturer" value={asset?.manufacturer} />
            )}
            {asset?.model && <DetailRow label="Model" value={asset?.model} />}
            {asset?.certification_number && (
              <DetailRow
                label="Certification"
                value={asset?.certification_number}
              />
            )}
          </div>

          <Separator />

          {/* Location */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Location
            </h4>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                {floorName && <p className="text-sm">{floorName}</p>}
                {buildingName && (
                  <p className="text-sm text-muted-foreground">
                    {buildingName}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Inspection Dates */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Inspection
            </h4>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div className="space-y-1">
                {asset?.last_service_date && (
                  <p className="text-sm">
                    Last:{" "}
                    {format(new Date(asset?.last_service_date), "dd MMM yyyy")}
                  </p>
                )}
                {asset?.next_inspection_due && (
                  <p className="text-sm">
                    Next:{" "}
                    {format(
                      new Date(asset?.next_inspection_due),
                      "dd MMM yyyy",
                    )}
                  </p>
                )}
                {!asset?.last_service_date && !asset?.next_inspection_due && (
                  <p className="text-sm text-muted-foreground">
                    No inspection records
                  </p>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Actions */}
          <div className="space-y-2">
            <Button
              className="w-full"
              onClick={() => navigate(`/assets/${asset?.id}`)}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              View Full Details
            </Button>
            {canAddCustomer && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate(`/surveys`)}
              >
                <ClipboardList className="mr-2 h-4 w-4" />
                Start Survey
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </div>
);
