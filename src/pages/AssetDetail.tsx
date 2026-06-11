import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getAsset,
  getAssetSurveyHistory,
  updateAsset,
} from "@/services/assets";
import { uploadAndGetUrl } from "@/services/files";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Plus,
  Loader2,
  ClipboardCheck,
  Calendar,
  Building,
  MapPin,
  Layers,
  History,
  ScrollText,
  QrCode,
  Printer,
} from "lucide-react";
import { AssetPassportTimeline } from "@/components/assets/AssetPassportTimeline";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { getAssetTypeLabel, getAssetTypeIcon } from "@/lib/assetTypes";
import { QRCodeSVG } from "qrcode.react";

const statusColors: Record<string, string> = {
  compliant: "bg-status-compliant",
  non_compliant: "bg-status-non-compliant",
  requires_inspection: "bg-status-attention",
  work_in_progress: "bg-status-in-progress",
  not_inspected: "bg-status-not-inspected",
};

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

const AssetDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const assetImageInputRef = useRef<HTMLInputElement>(null);
  const [assetImageUploading, setAssetImageUploading] = useState(false);
  const { canCreate } = useAuth();
  const canAddAsset = canCreate("asset_registry");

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

  const updateAssetImageMutation = useMutation({
    mutationFn: async (file: File) => {
      setAssetImageUploading(true);
      const uploaded = await uploadAndGetUrl(file, "asset_image");
      await updateAsset(id!, { image_file: uploaded.id } as any);
      return uploaded;
    },
    onSuccess: async () => {
      toast({ title: "Asset image updated" });
      await queryClient.invalidateQueries({ queryKey: ["asset", id] });
    },
    onError: (error: any) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setAssetImageUploading(false);
      if (assetImageInputRef.current) assetImageInputRef.current.value = "";
    },
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!asset) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Asset not found</p>
          <Button variant="link" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </AppLayout>
    );
  }

  const floor = (asset as any).floors ?? {
    id: (asset as any).floor,
    name: (asset as any).floor_name,
    floor_number: (asset as any).floor_number,
  };
  const building = (asset as any).floors?.buildings ?? {
    id: (asset as any).building_id,
    name: (asset as any).building_name,
    address: (asset as any).building_address,
  };
  const customer = (asset as any).floors?.buildings?.customers ?? {
    id: (asset as any).customer_id,
    name: (asset as any).customer_name,
  };
  const AssetIcon = getAssetTypeIcon(asset.asset_type);

  return (
    <AppLayout>
      <div className="space-y-6 pb-20">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/floors/${floor?.id}`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">{asset.asset_reference}</h1>
              <span
                className={`h-3 w-3 rounded-full ${statusColors[asset.compliance_status]}`}
              />
            </div>
            <p className="text-muted-foreground capitalize">
              {getAssetTypeLabel(asset.asset_type)} •{" "}
              {asset.compliance_status.split("_").join(" ")}
            </p>
          </div>
          {canAddAsset && (
            <Button onClick={() => navigate(`/surveys`)}>New Survey</Button>
          )}
        </div>

        {/* Asset Info Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AssetIcon className="h-4 w-4" />
                Asset Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Asset Type</p>
                  <p className="font-medium">
                    {getAssetTypeLabel(asset.asset_type)}
                  </p>
                </div>
                {asset.fire_rating && (
                  <div>
                    <p className="text-muted-foreground">Fire Rating</p>
                    <p className="font-medium">{asset.fire_rating}</p>
                  </div>
                )}
                {asset.asset_category && (
                  <div>
                    <p className="text-muted-foreground">Category</p>
                    <p className="font-medium capitalize">
                      {asset.asset_category.split("_").join(" ")}
                    </p>
                  </div>
                )}
                {asset.manufacturer && (
                  <div>
                    <p className="text-muted-foreground">Manufacturer</p>
                    <p className="font-medium">{asset.manufacturer}</p>
                  </div>
                )}
                {asset.model && (
                  <div>
                    <p className="text-muted-foreground">Model</p>
                    <p className="font-medium">{asset.model}</p>
                  </div>
                )}
                {asset.certification_number && (
                  <div>
                    <p className="text-muted-foreground">Certification</p>
                    <p className="font-medium">{asset.certification_number}</p>
                  </div>
                )}
                {asset.installation_date && (
                  <div>
                    <p className="text-muted-foreground">Installation Date</p>
                    <p className="font-medium">
                      {format(new Date(asset.installation_date), "d MMM yyyy")}
                    </p>
                  </div>
                )}
                {asset.warranty_expiry && (
                  <div>
                    <p className="text-muted-foreground">Warranty Expiry</p>
                    <p className="font-medium">
                      {format(new Date(asset.warranty_expiry), "d MMM yyyy")}
                    </p>
                  </div>
                )}
                {asset.last_service_date && (
                  <div>
                    <p className="text-muted-foreground">Last Service</p>
                    <p className="font-medium">
                      {format(new Date(asset.last_service_date), "d MMM yyyy")}
                    </p>
                  </div>
                )}
                {asset.service_interval_months && (
                  <div>
                    <p className="text-muted-foreground">Service Interval</p>
                    <p className="font-medium">
                      {asset.service_interval_months} months
                    </p>
                  </div>
                )}
                {asset.next_inspection_due && (
                  <div>
                    <p className="text-muted-foreground">Next Inspection</p>
                    <p className="font-medium">
                      {format(
                        new Date(asset.next_inspection_due),
                        "d MMM yyyy",
                      )}
                    </p>
                  </div>
                )}
              </div>
              {asset.notes && (
                <div>
                  <p className="text-muted-foreground text-sm">Notes</p>
                  <p className="text-sm">{asset.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Location
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div
                  className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary"
                  onClick={() =>
                    customer && navigate(`/customers/${customer.id}`)
                  }
                >
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <span>{customer?.name}</span>
                </div>
                <div
                  className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary"
                  onClick={() =>
                    building && navigate(`/buildings/${building.id}`)
                  }
                >
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <span>{building?.name}</span>
                  <span className="text-muted-foreground">
                    • {building?.address}
                  </span>
                </div>
                <div
                  className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary"
                  onClick={() => floor && navigate(`/floors/${floor.id}`)}
                >
                  <Layers className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {floor?.name} (Floor {floor?.floor_number})
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* QR Code Card */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <QrCode className="h-4 w-4" />
                    QR Code
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3">
                  <div
                    className="bg-white p-3 rounded-lg"
                    id="qr-code-container"
                  >
                    <QRCodeSVG
                      value={`${window.location.origin}/assets/${id}`}
                      size={140}
                      level="M"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    {asset.asset_reference}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const svg = document.querySelector(
                        "#qr-code-container svg",
                      );
                      if (!svg) return;
                      const svgData = new XMLSerializer().serializeToString(
                        svg,
                      );
                      const win = window.open("", "_blank");
                      if (win) {
                        win.document.write(`
                          <html><head><title>QR - ${asset.asset_reference}</title>
                          <style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;}
                          p{margin-top:12px;font-size:14px;}</style></head>
                          <body>${svgData}<p>${asset.asset_reference}</p>
                          <script>window.print();</script></body></html>
                        `);
                        win.document.close();
                      }
                    }}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print QR
                  </Button>
                </CardContent>
              </Card>

              {/* Asset Image Card */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <AssetIcon className="h-4 w-4" />
                    Asset Image
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="aspect-square w-full overflow-hidden rounded-lg border bg-muted/20">
                    {(asset as any)?.image_url ? (
                      <img
                        src={(asset as any).image_url}
                        alt="Asset"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>

                  <input
                    ref={assetImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      updateAssetImageMutation.mutate(file);
                    }}
                  />
                  {canAddAsset && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      disabled={
                        assetImageUploading ||
                        updateAssetImageMutation.isPending
                      }
                      onClick={() => assetImageInputRef.current?.click()}
                    >
                      {assetImageUploading ||
                      updateAssetImageMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : null}
                      {(asset as any)?.image_url
                        ? "Change Image"
                        : "Upload Image"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Tabs: Survey History & Asset Passport */}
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
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <ScrollText className="h-4 w-4" />
                  Golden Thread Lifecycle
                </CardTitle>
                <CardDescription>
                  Complete audit trail: installation, inspections, defects,
                  remediation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AssetPassportTimeline assetId={id!} asset={asset} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="surveys">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <History className="h-4 w-4" />
                  Survey History
                </CardTitle>
                <CardDescription>
                  All inspections for this asset
                </CardDescription>
              </CardHeader>
              <CardContent>
                {surveysLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (surveys?.length || 0) === 0 ? (
                  <div className="text-center py-8">
                    <ClipboardCheck className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground mb-4">No surveys yet</p>
                    <Button onClick={() => navigate(`/surveys`)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Start First Survey
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {surveys?.map((survey) => (
                      <div
                        key={survey.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                        onClick={() => navigate(`/surveys/${survey.id}`)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">
                                {format(
                                  new Date(survey.survey_date),
                                  "d MMM yyyy",
                                )}
                              </span>
                              <Badge variant={surveyStatusBadge(survey.status)}>
                                {survey.status.split("_").join(" ")}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {format(new Date(survey.created_at), "h:mm a")}
                            </p>
                          </div>
                        </div>
                        <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default AssetDetail;
