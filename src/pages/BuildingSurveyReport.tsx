import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { downloadBuildingSurveyReportXlsx, getBuildingSurveyReport } from "@/services/surveys";
import { getCompanyProfile } from "@/services/settings";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowLeft, Building2, MapPin, Calendar, User, AlertTriangle,
  AlertCircle, Info, CheckCircle2, XCircle, Clock, Layers,
  Receipt, FileText, Camera, Package, Download, Printer,
} from "lucide-react";
import { format } from "date-fns";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import { exportToCsv } from "@/lib/exportCsv";

type AssetSurveyResult = {
  asset_id: string;
  asset_reference: string;
  asset_type: string;
  fire_rating: string | null;
  floor_name: string;
  floor_number: number;
  zone: string | null;
  survey_id: string | null;
  survey_status: string | null;
  survey_date: string | null;
  door_leaf_condition: string | null;
  frame_assembly_condition: string | null;
  hinges_condition: string | null;
  gap_head_mm: number | null;
  gap_left_mm: number | null;
  gap_right_mm: number | null;
  gap_bottom_mm: number | null;
  smoke_seals_condition: string | null;
  door_closer_type: string | null;
  door_closer_operation: string | null;
  locks_handles_condition: string | null;
  glass_panel_condition: string | null;
  ironmongery_condition: string | null;
  overall_notes: string | null;
  defects: Array<{
    id: string;
    defect_name: string;
    severity: string;
    component: string;
    notes: string | null;
  }>;
  photos: Array<{
    id: string;
    photo_url: string;
    caption: string | null;
    component: string | null;
  }>;
};

export default function BuildingSurveyReport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Fetch company profile for branding
  const { data: companyProfile } = useQuery({
    queryKey: ["company-profile-branding"],
    queryFn: () => getCompanyProfile(),
  });

  const { data: report, isLoading } = useQuery({
    queryKey: ["building-survey-report", id],
    queryFn: async () => {
      const data = await getBuildingSurveyReport(id!);

      // Normalize backend response to the shape this page expects.
      const survey = {
        ...(data.survey || data),
        survey_date: data.survey_date || data.survey?.survey_date || data?.survey?.date || null,
        status: data.status || data.survey?.status || "draft",
        buildings: {
          name: data.building_name || data.survey?.buildings?.name || "",
          address: data.building_address || data.survey?.buildings?.address || "",
          customers: {
            name: data.customer_name || data.survey?.buildings?.customers?.name || null,
          },
        },
      };

      const surveyor = data.surveyor || (
        data.surveyor_name
          ? { full_name: data.surveyor_name, email: null }
          : null
      );

      const rawAssetResults: any[] =
        data.asset_results || data.assetResults || data.survey_results || [];

      const assetResults: AssetSurveyResult[] = rawAssetResults.map((a: any) => ({
        ...a,
        survey_status: a.survey_status ?? a.status ?? null,
        defects: Array.isArray(a.defects) ? a.defects : [],
        photos: Array.isArray(a.photos) ? a.photos : [],
      }));

      const floors = Array.isArray(data.floors) && data.floors.length > 0
        ? data.floors
        : Array.from(
          new Map(
            assetResults.map((a) => [
              `${a.floor_number}-${a.floor_name}`,
              {
                id: `${a.floor_number}-${a.floor_name}`,
                name: a.floor_name || "Unknown Floor",
                floor_number: a.floor_number ?? 0,
              },
            ])
          ).values()
        );

      // Sort asset results
      assetResults.sort((a: AssetSurveyResult, b: AssetSurveyResult) => {
        if (a.floor_number !== b.floor_number) return a.floor_number - b.floor_number;
        return a.asset_reference.localeCompare(b.asset_reference);
      });

      const totalAssets = assetResults.length;
      const surveyedAssets = assetResults.filter((a: AssetSurveyResult) => a.survey_id).length;
      const totalDefects = assetResults.reduce((acc: number, a: AssetSurveyResult) => acc + a.defects.length, 0);
      const criticalDefects = assetResults.reduce((acc: number, a: AssetSurveyResult) => acc + a.defects.filter((d: any) => d.severity === "critical").length, 0);
      const majorDefects = assetResults.reduce((acc: number, a: AssetSurveyResult) => acc + a.defects.filter((d: any) => d.severity === "major").length, 0);
      const minorDefects = assetResults.reduce((acc: number, a: AssetSurveyResult) => acc + a.defects.filter((d: any) => d.severity === "minor").length, 0);

      return {
        survey,
        surveyor,
        floors,
        assetResults,
        stats: data.stats || {
          totalAssets,
          surveyedAssets,
          totalDefects,
          criticalDefects,
          majorDefects,
          minorDefects,
        },
      };
    },
    enabled: !!id,
  });

  const handleExportExcel = async () => {
    if (!report?.survey?.building) {
      console.error("Building ID not loaded yet");
      return;
    }
    // Pass the actual building ID, not the survey ID!
    await downloadBuildingSurveyReportXlsx(report.survey.building);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />Critical</Badge>;
      case "major":
        return <Badge className="gap-1 bg-amber-500 hover:bg-amber-600 text-white"><AlertCircle className="h-3 w-3" />Major</Badge>;
      case "minor":
        return <Badge variant="secondary" className="gap-1"><Info className="h-3 w-3" />Minor</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case "approved": return <CheckCircle2 className="h-4 w-4 text-primary" />;
      case "rejected": return <XCircle className="h-4 w-4 text-destructive" />;
      case "submitted": case "under_review": return <Clock className="h-4 w-4 text-muted-foreground" />;
      case "in_progress": return <Clock className="h-4 w-4 text-amber-500" />;
      default: return <Package className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getConditionColor = (condition: string | null) => {
    if (!condition) return "text-muted-foreground";
    const lower = condition.toLowerCase();
    if (lower.includes("good") || lower.includes("satisfactory")) return "text-primary";
    if (lower.includes("fair") || lower.includes("minor")) return "text-amber-600";
    if (lower.includes("poor") || lower.includes("damaged") || lower.includes("missing")) return "text-destructive";
    return "text-foreground";
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!report) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold">Survey not found</h2>
          <Button onClick={() => navigate("/surveys")} className="mt-4">Back to Surveys</Button>
        </div>
      </AppLayout>
    );
  }

  const brandPrimary = companyProfile?.primary_color || undefined;

  return (
    <AppLayout>
      <div className="space-y-6 print:space-y-4">
        {/* Header - hidden in print, replaced by brand header */}
        <div className="flex items-start justify-between print:hidden">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => navigate("/surveys")}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <FileText className="h-6 w-6" />
              <h1 className="text-2xl font-bold">Survey Report</h1>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrintPDF}>
              <Printer className="h-4 w-4 mr-2" />PDF
            </Button>
            <Button variant="outline" onClick={handleExportExcel}>
              <Download className="h-4 w-4 mr-2" />Excel
            </Button>
{/* <Button variant="outline" asChild>
              <Link to={`/building-survey/${id}`}>
                <Package className="h-4 w-4 mr-2" />Edit Survey
              </Link>
            </Button> */}
            <Button asChild>
              <Link to={`/quotations/generate/${id}`}>
                <Receipt className="h-4 w-4 mr-2" />Generate Quotation
              </Link>
            </Button>
          </div>
        </div>

        {/* Print-only branded header */}
        <div className="hidden print:block">
          <div className="flex items-center justify-between border-b-2 pb-4 mb-4" style={{ borderColor: brandPrimary }}>
            <div>
              {companyProfile?.logo_url && (
                <img src={companyProfile.logo_url} alt="Company logo" className="h-12 mb-2" />
              )}
              <h1 className="text-xl font-bold" style={{ color: brandPrimary }}>
                {companyProfile?.company_name || "Survey Report"}
              </h1>
              {companyProfile?.address && <p className="text-xs text-muted-foreground">{companyProfile.address}</p>}
              {companyProfile?.phone && <p className="text-xs text-muted-foreground">{companyProfile.phone}</p>}
            </div>
            <div className="text-right">
              <h2 className="text-lg font-semibold">Fire Door Survey Report</h2>
              <p className="text-sm text-muted-foreground">Date: {format(new Date(report.survey.survey_date), "dd MMM yyyy")}</p>
              <p className="text-sm text-muted-foreground">Building: {report.survey.buildings.name}</p>
            </div>
          </div>
        </div>

        <Card className="print:border-0 print:shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {report.survey.buildings.name}
            </CardTitle>
            <CardDescription className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {report.survey.buildings.address}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Customer</span>
                <p className="font-medium">{report.survey.buildings.customers?.name || "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Surveyor</span>
                <p className="font-medium flex items-center gap-1">
                  <User className="h-4 w-4" />
                  {report.surveyor?.full_name || report.surveyor?.email || "Unknown"}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Survey Date</span>
                <p className="font-medium flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(report.survey.survey_date), "dd MMM yyyy")}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Status</span>
                <div className="mt-1">
                  <Badge variant={
                    report.survey.status === "completed" || report.survey.status === "submitted" ? "default" : "outline"
                  }>
                    {report.survey.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 print:grid-cols-6">
          <Card className="print:border print:shadow-none"><CardContent className="pt-4"><div className="text-2xl font-bold">{report.stats.totalAssets}</div><p className="text-sm text-muted-foreground">Total Assets</p></CardContent></Card>
          <Card className="print:border print:shadow-none"><CardContent className="pt-4"><div className="text-2xl font-bold text-primary">{report.stats.surveyedAssets}</div><p className="text-sm text-muted-foreground">Surveyed</p></CardContent></Card>
          <Card className="print:border print:shadow-none"><CardContent className="pt-4"><div className="text-2xl font-bold">{report.stats.totalDefects}</div><p className="text-sm text-muted-foreground">Total Defects</p></CardContent></Card>
          <Card className="print:border print:shadow-none"><CardContent className="pt-4"><div className="text-2xl font-bold text-destructive">{report.stats.criticalDefects}</div><p className="text-sm text-muted-foreground">Critical</p></CardContent></Card>
          <Card className="print:border print:shadow-none"><CardContent className="pt-4"><div className="text-2xl font-bold text-amber-600">{report.stats.majorDefects}</div><p className="text-sm text-muted-foreground">Major</p></CardContent></Card>
          <Card className="print:border print:shadow-none"><CardContent className="pt-4"><div className="text-2xl font-bold">{report.stats.minorDefects}</div><p className="text-sm text-muted-foreground">Minor</p></CardContent></Card>
        </div>

        <Card className="print:border-0 print:shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Asset Inspection Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.floors.map((floor) => {
              const floorAssets = report.assetResults.filter(a => a.floor_name === floor.name);
              if (floorAssets.length === 0) return null;

              return (
                <div key={floor.id}>
                  <h3 className="font-medium flex items-center gap-2 mb-3">
                    <Layers className="h-4 w-4" />
                    {floor.name}
                    <Badge variant="secondary">{floorAssets.length} assets</Badge>
                    {(floor as any).zone && (
                      <Badge variant="outline" className="text-xs">{(floor as any).zone}</Badge>
                    )}
                  </h3>

                  <Accordion type="multiple" className="space-y-2 print:space-y-1">
                    {floorAssets.map((asset) => (
                      <AccordionItem key={asset.asset_id} value={asset.asset_id} className="border rounded-lg px-4 print:break-inside-avoid">
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-4 text-left">
                            {getStatusIcon(asset.survey_status)}
                            <span className="font-medium">{asset.asset_reference}</span>
                            <Badge variant="outline">{getAssetTypeLabel(asset.asset_type)}</Badge>
                            {asset.fire_rating && <Badge variant="outline">{asset.fire_rating}</Badge>}
                            {asset.defects.length > 0 && (
                              <Badge variant="destructive" className="gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                {asset.defects.length} defect{asset.defects.length > 1 ? "s" : ""}
                              </Badge>
                            )}
                            {asset.photos.length > 0 && (
                              <Badge variant="secondary" className="gap-1">
                                <Camera className="h-3 w-3" />
                                {asset.photos.length}
                              </Badge>
                            )}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-4 space-y-4">
                          {asset.survey_id ? (
                            <>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Door Leaf</span>
                                  <p className={getConditionColor(asset.door_leaf_condition)}>
                                    {asset.door_leaf_condition || "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Frame</span>
                                  <p className={getConditionColor(asset.frame_assembly_condition)}>
                                    {asset.frame_assembly_condition || "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Hinges</span>
                                  <p className={getConditionColor(asset.hinges_condition)}>
                                    {asset.hinges_condition || "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Smoke Seals</span>
                                  <p className={getConditionColor(asset.smoke_seals_condition)}>
                                    {asset.smoke_seals_condition || "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Door Closer</span>
                                  <p className={getConditionColor(asset.door_closer_operation)}>
                                    {asset.door_closer_type ? `${asset.door_closer_type} - ${asset.door_closer_operation || "N/A"}` : "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Locks & Handles</span>
                                  <p className={getConditionColor(asset.locks_handles_condition)}>
                                    {asset.locks_handles_condition || "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Ironmongery</span>
                                  <p className={getConditionColor(asset.ironmongery_condition)}>
                                    {asset.ironmongery_condition || "Not assessed"}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Glass Panel</span>
                                  <p className={getConditionColor(asset.glass_panel_condition)}>
                                    {asset.glass_panel_condition || "N/A"}
                                  </p>
                                </div>
                              </div>

                              {(asset.gap_head_mm || asset.gap_left_mm || asset.gap_right_mm || asset.gap_bottom_mm) && (
                                <div className="bg-muted/50 rounded-lg p-3">
                                  <span className="text-sm font-medium">Gap Measurements (mm)</span>
                                  <div className="grid grid-cols-4 gap-2 mt-2 text-sm">
                                    <div>Head: {asset.gap_head_mm ?? "—"}</div>
                                    <div>Left: {asset.gap_left_mm ?? "—"}</div>
                                    <div>Right: {asset.gap_right_mm ?? "—"}</div>
                                    <div>Bottom: {asset.gap_bottom_mm ?? "—"}</div>
                                  </div>
                                </div>
                              )}

                              {asset.defects.length > 0 && (
                                <div>
                                  <span className="text-sm font-medium">Defects Found</span>
                                  <Table className="mt-2">
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>Defect</TableHead>
                                        <TableHead>Component</TableHead>
                                        <TableHead>Severity</TableHead>
                                        <TableHead>Notes</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {asset.defects.map((defect) => (
                                        <TableRow key={defect.id}>
                                          <TableCell className="font-medium">{defect.defect_name}</TableCell>
                                          <TableCell>{defect.component}</TableCell>
                                          <TableCell>{getSeverityBadge(defect.severity)}</TableCell>
                                          <TableCell className="text-muted-foreground">{defect.notes || "—"}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              )}

                              {asset.photos.length > 0 && (
                                <div>
                                  <span className="text-sm font-medium">Photos</span>
                                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mt-2">
                                    {asset.photos.map((photo) => (
                                      <a key={photo.id} href={photo.photo_url} target="_blank" rel="noopener noreferrer"
                                        className="block aspect-square rounded-md overflow-hidden border hover:ring-2 ring-primary transition-all">
                                        <img src={photo.photo_url} alt={photo.caption || "Survey photo"} className="w-full h-full object-cover" />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {asset.overall_notes && (
                                <div className="bg-muted/50 rounded-lg p-3">
                                  <span className="text-sm font-medium">Notes</span>
                                  <p className="text-sm mt-1">{asset.overall_notes}</p>
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="text-muted-foreground text-sm">This asset has not been surveyed yet.</p>
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
