import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { downloadBuildingSurveyReportXlsx, fetchAiSurveyResults, getBuildingSurveyReport } from "@/services/surveys";
import { getCompanyProfile } from "@/services/settings";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, AlertTriangle,
  AlertCircle, Info, CheckCircle2, XCircle, Clock,
  Receipt, FileText, Camera, Package, Download, Printer,
} from "lucide-react";
import { format } from "date-fns";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import { STANDARD_CHECKLISTS } from "@/lib/inspectionChecklists";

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
    sor?: Array<{
      sor_code: string;
      short_description: string;
      description: string;
      category: string;
      price: string;
      unit: string;
    }>;
  }>;
  photos: Array<{
    id: string;
    photo_url: string;
    caption: string | null;
    component: string | null;
  }>;
};

// ── Shared table-row component matching the image layout ──────────────────────
function FormRow({ label, value, fullWidth }: { label: string; value: React.ReactNode; fullWidth?: boolean }) {
  return (
    <div className={`flex border-b border-gray-200 min-h-[32px] ${fullWidth ? "" : ""}`}>
      <div className="w-48 shrink-0 bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 flex items-start border-r border-gray-200">
        {label}
      </div>
      <div className="flex-1 px-3 py-1.5 text-xs text-gray-800 bg-white">
        {value || <span className="text-gray-400">—</span>}
      </div>
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="bg-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 border-b border-gray-300">
      {title}
    </div>
  );
}

function DefectTwoCol({ leftLabel, leftValue, rightLabel, rightValue }: {
  leftLabel: string; leftValue: React.ReactNode;
  rightLabel: string; rightValue: React.ReactNode;
}) {
  return (
    <div className="flex border-b border-gray-200 min-h-[32px]">
      <div className="w-48 shrink-0 bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 flex items-start border-r border-gray-200">
        {leftLabel}
      </div>
      <div className="flex-1 px-3 py-1.5 text-xs text-gray-800 bg-white border-r border-gray-200">
        {leftValue || <span className="text-gray-400">—</span>}
      </div>
      <div className="w-48 shrink-0 bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 flex items-start border-r border-gray-200">
        {rightLabel}
      </div>
      <div className="flex-1 px-3 py-1.5 text-xs text-gray-800 bg-white">
        {rightValue || <span className="text-gray-400">—</span>}
      </div>
    </div>
  );
}

export default function BuildingSurveyReport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const checklistMap = STANDARD_CHECKLISTS.reduce((acc, checklist) => {
    checklist.items.forEach((item) => {
      acc[item.label.toLowerCase().trim()] = item.id;
    });
    return acc;
  }, {} as Record<string, string>);

  const { data: companyProfile } = useQuery({
    queryKey: ["company-profile-branding"],
    queryFn: () => getCompanyProfile(),
  });

  const { data: report, isLoading } = useQuery({
    queryKey: ["building-survey-report", id],
    queryFn: async () => {
      const data = await getBuildingSurveyReport(id!);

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
        data.surveyor_name ? { full_name: data.surveyor_name, email: null } : null
      );

      const rawAssetResults: any[] = data.asset_results || data.assetResults || data.survey_results || [];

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
              { id: `${a.floor_number}-${a.floor_name}`, name: a.floor_name || "Unknown Floor", floor_number: a.floor_number ?? 0 },
            ])
          ).values()
        );

      assetResults.sort((a, b) => {
        if (a.floor_number !== b.floor_number) return a.floor_number - b.floor_number;
        return a.asset_reference.localeCompare(b.asset_reference);
      });

      const totalAssets = assetResults.length;
      const surveyedAssets = assetResults.filter((a) => a.survey_id).length;
      const totalDefects = assetResults.reduce((acc, a) => acc + a.defects.length, 0);
      const criticalDefects = assetResults.reduce((acc, a) => acc + a.defects.filter((d: any) => d.severity === "critical").length, 0);
      const majorDefects = assetResults.reduce((acc, a) => acc + a.defects.filter((d: any) => d.severity === "major").length, 0);
      const minorDefects = assetResults.reduce((acc, a) => acc + a.defects.filter((d: any) => d.severity === "minor").length, 0);

      return {
        survey, surveyor, floors, assetResults,
        stats: data.stats || { totalAssets, surveyedAssets, totalDefects, criticalDefects, majorDefects, minorDefects },
      };
    },
    enabled: !!id,
  });

  const surveyIds = report?.assetResults?.map((a) => a.survey_id).filter(Boolean) || [];

  const { data: aiResults } = useQuery({
    queryKey: ["ai-survey-results", surveyIds],
    queryFn: async () => {
      const results = await Promise.all(surveyIds.map((sid) => fetchAiSurveyResults(sid!)));
      return results.flat();
    },
    enabled: surveyIds.length > 0,
  });

  const enrichedAssetResults = (report?.assetResults || []).map((asset) => ({
    ...asset,
    defects: (asset.defects || []).map((d: any) => {
      const checklist = checklistMap[d?.item] || {};
      const checklistId = checklistMap[(checklist?.label || d?.item || "").toLowerCase().trim()] || d?.item;
      const aiItem = (aiResults || []).find((ai: any) => ai.checklist_item === checklistId);
      return {
        id: `${d?.checklist}-${d.item}`,
        defect_name: checklist?.label || d?.item,
        sor: aiItem?.sor || [],
        rectification: aiItem?.rectification || [],
      };
    }),
  }));

  const handleExportExcel = async () => {
    if (!report?.survey?.building) return;
    await downloadBuildingSurveyReportXlsx(report.survey.building);
  };

  const handlePrintPDF = () => window.print();

  const getConditionColor = (condition: string | null) => {
    if (!condition) return "text-gray-400";
    const lower = condition.toLowerCase();
    if (lower.includes("good") || lower.includes("satisfactory")) return "text-green-700";
    if (lower.includes("fair") || lower.includes("minor")) return "text-amber-600";
    if (lower.includes("poor") || lower.includes("damaged") || lower.includes("missing")) return "text-red-600";
    return "text-gray-800";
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

  const brandPrimary = companyProfile?.primary_color || "#2d2a5e";

  return (
    <AppLayout>
      <div className="space-y-4 print:space-y-2">

        {/* ── Top action bar (hidden in print) ── */}
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/surveys")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <FileText className="h-5 w-5" />
            <h1 className="text-xl font-bold">Survey Report</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePrintPDF}>
              <Printer className="h-4 w-4 mr-2" />PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <Download className="h-4 w-4 mr-2" />Excel
            </Button>
            <Button size="sm" asChild>
              <Link to={`/quotations/generate/${id}`}>
                <Receipt className="h-4 w-4 mr-2" />Generate Quotation
              </Link>
            </Button>
          </div>
        </div>

        {/* ── Main report card ── */}
        <div className="border border-gray-300 rounded-sm overflow-hidden text-sm shadow-sm">

          {/* Dark navy header bar — matches the image */}
          <div
            className="px-4 py-2 flex items-center justify-between print:flex"
          >
            <div className="text-center">
              <div className="text-sm font-bold">
                {report.survey.buildings.name} — Survey Report
              </div>
              {companyProfile?.company_name && (
                <div className="text-white/70 text-xs">{companyProfile.company_name}</div>
              )}
            </div>
            </div>
          </div>

          {/* ── Survey meta rows ── */}
          <FormRow label="Report Number" value={id} />
          <FormRow label="Client" value={report.survey.buildings.customers?.name} />
          <FormRow label="Site Address" value={report.survey.buildings.address} />
          <FormRow
            label="Survey Date"
            value={report.survey.survey_date
              ? format(new Date(report.survey.survey_date), "dd MMM yyyy")
              : null}
          />
          <FormRow
            label="Surveyor"
            value={report.surveyor?.full_name || report.surveyor?.email}
          />
          <FormRow
            label="Status"
            value={
              <Badge
                variant={report.survey.status === "completed" || report.survey.status === "submitted" ? "default" : "outline"}
                className="text-xs"
              >
                {report.survey.status.replace("_", " ")}
              </Badge>
            }
          />

          {/* ── Summary stats ── */}
          <SectionHeader title="Survey Summary" />
          <div className="flex border-b border-gray-200">
            {[
              { label: "Total Assets", value: report.stats.totalAssets, color: "text-gray-800" },
              { label: "Surveyed", value: report.stats.surveyedAssets, color: "text-green-700" },
              { label: "Total Defects", value: report.stats.totalDefects, color: "text-gray-800" },
              { label: "Critical", value: report.stats.criticalDefects, color: "text-red-600" },
              { label: "Major", value: report.stats.majorDefects, color: "text-amber-600" },
              { label: "Minor", value: report.stats.minorDefects, color: "text-gray-600" },
            ].map((s) => (
              <div key={s.label} className="flex-1 text-center py-3 border-r border-gray-200 last:border-r-0 bg-white">
                <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* ── Per-floor asset results ── */}
          {report.floors.map((floor) => {
            const floorAssets = report.assetResults.filter((a) => a.floor_name === floor.name);
            if (floorAssets.length === 0) return null;

            return (
              <div key={floor.id}>
                {/* Floor header */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-300 border-b border-gray-400 text-xs font-semibold text-gray-700">
                  {floor.name}
                  <span className="text-gray-500 font-normal">— {floorAssets.length} assets</span>
                </div>

                {floorAssets.map((asset, assetIdx) => {
                  const enriched = enrichedAssetResults.find((a) => a.asset_id === asset.asset_id);

                  return (
                    <div key={asset.asset_id} className={assetIdx > 0 ? "border-t-2 border-gray-300" : ""}>

                      {/* Asset header row */}
                      <div
                        className="flex items-center gap-3 px-3 py-1.5 border-b border-gray-200 text-xs font-medium text-white"
                        style={{ backgroundColor: "#4a4780" }}
                      >
                        <span>{asset.asset_reference}</span>
                        <span className="opacity-70">|</span>
                        <span className="opacity-80">{getAssetTypeLabel(asset.asset_type)}</span>
                        {asset.fire_rating && <span className="opacity-70">| {asset.fire_rating}</span>}
                        {asset.defects.length > 0 && (
                          <span className="ml-auto flex items-center gap-1 bg-red-500 rounded px-1.5 py-0.5">
                            <AlertTriangle className="h-3 w-3" />
                            {asset.defects.length} defect{asset.defects.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>

                      {asset.survey_id ? (
                        <>
                          {/* Condition rows — two-column like the image */}
                          <DefectTwoCol
                            leftLabel="Door Leaf"
                            leftValue={<span className={getConditionColor(asset.door_leaf_condition)}>{asset.door_leaf_condition || "Not assessed"}</span>}
                            rightLabel="Frame Assembly"
                            rightValue={<span className={getConditionColor(asset.frame_assembly_condition)}>{asset.frame_assembly_condition || "Not assessed"}</span>}
                          />
                          <DefectTwoCol
                            leftLabel="Hinges"
                            leftValue={<span className={getConditionColor(asset.hinges_condition)}>{asset.hinges_condition || "Not assessed"}</span>}
                            rightLabel="Smoke Seals"
                            rightValue={<span className={getConditionColor(asset.smoke_seals_condition)}>{asset.smoke_seals_condition || "Not assessed"}</span>}
                          />
                          <DefectTwoCol
                            leftLabel="Door Closer"
                            leftValue={
                              <span className={getConditionColor(asset.door_closer_operation)}>
                                {asset.door_closer_type ? `${asset.door_closer_type} — ${asset.door_closer_operation || "N/A"}` : "Not assessed"}
                              </span>
                            }
                            rightLabel="Locks & Handles"
                            rightValue={<span className={getConditionColor(asset.locks_handles_condition)}>{asset.locks_handles_condition || "Not assessed"}</span>}
                          />
                          <DefectTwoCol
                            leftLabel="Ironmongery"
                            leftValue={<span className={getConditionColor(asset.ironmongery_condition)}>{asset.ironmongery_condition || "Not assessed"}</span>}
                            rightLabel="Glass Panel"
                            rightValue={<span className={getConditionColor(asset.glass_panel_condition)}>{asset.glass_panel_condition || "N/A"}</span>}
                          />

                          {/* Gap measurements */}
                          {(asset.gap_head_mm || asset.gap_left_mm || asset.gap_right_mm || asset.gap_bottom_mm) && (
                            <FormRow
                              label="Gap Measurements (mm)"
                              value={
                                <span className="flex gap-4">
                                  <span>Head: {asset.gap_head_mm ?? "—"}</span>
                                  <span>Left: {asset.gap_left_mm ?? "—"}</span>
                                  <span>Right: {asset.gap_right_mm ?? "—"}</span>
                                  <span>Bottom: {asset.gap_bottom_mm ?? "—"}</span>
                                </span>
                              }
                            />
                          )}

                          {/* ── Defects section ── */}
                          {enriched && enriched.defects.length > 0 && (
                            <>
                              <SectionHeader title="Defects" />
                              {enriched.defects.map((defect, di) => (
                                <div key={defect.id}>
                                  <SectionHeader title={`Section ${di + 1}`} />

                                  <DefectTwoCol
                                    leftLabel="Action"
                                    leftValue={defect.defect_name}
                                    rightLabel="Action"
                                    rightValue={defect.defect_name}
                                  />

                                  {/* SOR rows */}
                                  {defect.sor && defect.sor.length > 0 ? (
                                    <>
                                      {/* SOR table header */}
                                      <div className="flex border-b border-gray-300 bg-gray-200 text-xs font-semibold text-gray-700">
                                        <div className="w-24 px-3 py-1 border-r border-gray-300">Code</div>
                                        <div className="flex-1 px-3 py-1 border-r border-gray-300">Description</div>
                                        <div className="w-28 px-3 py-1 border-r border-gray-300">Category</div>
                                        <div className="w-20 px-3 py-1 border-r border-gray-300">Price</div>
                                        <div className="w-16 px-3 py-1">Unit</div>
                                      </div>
                                      {defect.sor.map((sor: any, si: number) => (
                                        <div key={si} className="flex border-b border-gray-200 bg-white text-xs">
                                          <div className="w-24 px-3 py-1.5 border-r border-gray-200 font-mono text-gray-700">{sor.sor_code}</div>
                                          <div className="flex-1 px-3 py-1.5 border-r border-gray-200 text-gray-800">{sor.short_description || sor.description}</div>
                                          <div className="w-28 px-3 py-1.5 border-r border-gray-200 text-gray-600">{sor.category}</div>
                                          <div className="w-20 px-3 py-1.5 border-r border-gray-200 text-gray-800">£{sor.price}</div>
                                          <div className="w-16 px-3 py-1.5 text-gray-600">{sor.unit}</div>
                                        </div>
                                      ))}
                                    </>
                                  ) : (
                                    <FormRow label="Description of Defect" value={<span className="text-gray-400">No SOR available</span>} />
                                  )}

                                  {/* Photos of defect */}
                                  {asset.photos.length > 0 && (
                                    <div className="flex border-b border-gray-200 min-h-[120px]">
                                      <div className="w-48 shrink-0 bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 border-r border-gray-200">
                                        Photos of Defect
                                      </div>
                                      <div className="flex-1 px-3 py-2 bg-white flex flex-wrap gap-2">
                                        {asset.photos.map((photo) => (
                                          <a key={photo.id} href={photo.photo_url} target="_blank" rel="noopener noreferrer"
                                            className="block w-28 h-28 rounded overflow-hidden border border-gray-300 hover:ring-2 ring-blue-400 transition-all">
                                            <img src={photo.photo_url} alt={photo.caption || "Survey photo"} className="w-full h-full object-cover" />
                                          </a>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </>
                          )}

                          {/* Photos (no defect) */}
                          {(!enriched || enriched.defects.length === 0) && asset.photos.length > 0 && (
                            <div className="flex border-b border-gray-200 min-h-[120px]">
                              <div className="w-48 shrink-0 bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 border-r border-gray-200">
                                Photos
                              </div>
                              <div className="flex-1 px-3 py-2 bg-white flex flex-wrap gap-2">
                                {asset.photos.map((photo) => (
                                  <a key={photo.id} href={photo.photo_url} target="_blank" rel="noopener noreferrer"
                                    className="block w-28 h-28 rounded overflow-hidden border border-gray-300 hover:ring-2 ring-blue-400 transition-all">
                                    <img src={photo.photo_url} alt={photo.caption || "Survey photo"} className="w-full h-full object-cover" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Notes */}
                          {asset.overall_notes && (
                            <>
                              <SectionHeader title="Note" />
                              <FormRow label="Report Comments" value={asset.overall_notes} />
                            </>
                          )}
                        </>
                      ) : (
                        <div className="px-3 py-2 text-xs text-gray-400 bg-white border-b border-gray-200">
                          This asset has not been surveyed yet.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}