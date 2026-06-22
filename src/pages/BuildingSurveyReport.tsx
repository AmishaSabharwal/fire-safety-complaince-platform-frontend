import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  downloadBuildingSurveyReportPdf,
  downloadBuildingSurveyReportXlsx,
  fetchAiSurveyResults,
  getBuildingSurveyReport,
} from "@/services/surveys";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  AlertTriangle,
  Receipt,
  FileText,
  Download,
  Printer,
  ChevronDown,
  ChevronRight,
  Building2,
  Image as ImageIcon,
  Wrench,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import { STANDARD_CHECKLISTS } from "@/lib/inspectionChecklists";
import { useState, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";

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
  signature: string | null;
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
    rectification?: string[];
    image?: string | null;
  }>;
  photos: Array<{
    id: string;
    photo_url: string;
    caption: string | null;
    component: string | null;
  }>;
};

// ── Condition badge ──────────────────────────────────────────────────────────
function ConditionBadge({ value }: { value: string | null }) {
  if (!value) return <span className="text-gray-600 text-xs">—</span>;
  const lower = value.toLowerCase();
  let cls = "text-xs font-medium px-2 py-0.5 rounded-full ";
  if (lower.includes("good") || lower.includes("satisfactory"))
    cls += "bg-emerald-50 text-emerald-700 border border-emerald-200";
  else if (lower.includes("fair") || lower.includes("minor"))
    cls += "bg-amber-50 text-amber-700 border border-amber-200";
  else if (
    lower.includes("poor") ||
    lower.includes("damaged") ||
    lower.includes("missing")
  )
    cls += "bg-red-50 text-red-700 border border-red-200";
  else cls += "bg-gray-100 text-gray-700 border border-gray-200";
  return <span className={cls}>{value}</span>;
}

// ── Defect card ──────────────────────────────────────────────────────────────
function DefectCard({
  defect,
  defectIndex,
}: {
  defect: AssetSurveyResult["defects"][0];
  defectIndex: number;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div
      className="border border-red-200 rounded-lg overflow-hidden bg-white"
      id={`defect-${defect?.id}`}
    >
      {/* Defect header */}
      <button
        className="w-full flex items-center gap-3 px-4 py-2.5 bg-red-50 hover:bg-red-100 transition-colors text-left"
        onClick={() => setOpen((p) => !p)}
      >
        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold shrink-0">
          {defectIndex + 1}
        </span>
        <span className="flex-1 text-sm font-medium text-red-800">
          {defect?.defect_name || "Unnamed Defect"}
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-red-400 shrink-0" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-red-400 shrink-0" />
        )}
      </button>

      {open && (
        <div className="divide-y divide-gray-100">
          {/* Defect photos */}
          {(defect?.image || defect?.rectification?.length > 0) && (
            <div className="flex flex-col gap-4 p-3 md:flex-row md:items-start">
              {/* LEFT: Rectification */}
              {defect?.rectification?.length > 0 && (
                <div className="flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-2 flex items-center gap-1">
                    <Wrench className="h-3 w-3" /> Rectification
                  </div>

                  <ul className="space-y-1">
                    {defect.rectification.map((r, ri) => (
                      <li
                        key={ri}
                        className="flex items-start gap-2 text-xs text-gray-700"
                      >
                        <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* RIGHT: Image */}
              {defect?.image && (
                <div className="shrink-0 self-start">
                  <a
                    href={defect.image}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-24 w-24 overflow-hidden rounded-md border border-gray-200 transition-all hover:ring-2 ring-blue-400 sm:h-28 sm:w-28"
                  >
                    <img
                      src={defect.image}
                      alt="Defect photo"
                      className="w-full h-full object-cover"
                    />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Asset accordion ──────────────────────────────────────────────────────────
function AssetAccordion({
  asset,
  enriched,
  assetRef,
  isOpen,
  onToggle,
}: {
  asset: AssetSurveyResult;
  enriched: AssetSurveyResult;
  assetRef: React.RefObject<HTMLDivElement>;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const open = isOpen;

  const conditionFields = [
    { label: "Door Leaf", value: asset?.door_leaf_condition },
    { label: "Frame Assembly", value: asset?.frame_assembly_condition },
    { label: "Hinges", value: asset?.hinges_condition },
    { label: "Smoke Seals", value: asset?.smoke_seals_condition },
    {
      label: "Door Closer",
      value: asset?.door_closer_type
        ? `${asset?.door_closer_type}${asset?.door_closer_operation ? ` — ${asset?.door_closer_operation}` : ""}`
        : asset?.door_closer_operation,
    },
    { label: "Locks & Handles", value: asset?.locks_handles_condition },
    { label: "Ironmongery", value: asset?.ironmongery_condition },
    { label: "Glass Panel", value: asset?.glass_panel_condition },
  ].filter((f) => f.value);

  const hasGaps =
    asset?.gap_head_mm ||
    asset?.gap_left_mm ||
    asset?.gap_right_mm ||
    asset?.gap_bottom_mm;

  // Asset-level photos (not matched to specific defect)
  const assetPhotos = asset?.photos.filter(
    (p) =>
      !p?.component ||
      enriched?.defects?.every(
        (d) =>
          !p?.component
            ?.toLowerCase()
            .includes((d.defect_name || "").toLowerCase().substring(0, 8)),
      ),
  );

  return (
    <div
      ref={assetRef}
      id={`asset-${asset?.asset_id}`}
      className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm"
    >
      {/* Asset header */}
      <button
        className="w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 sm:items-center"
        style={{ background: open ? "#f8f9fa" : "white" }}
        onClick={onToggle}
      >
        <div
          className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 text-white text-xs font-bold"
          style={{ backgroundColor: "#343336" }}
        >
          {asset?.asset_reference?.slice(-2)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-gray-900">
            {asset?.asset_reference}
          </div>
          <div className="text-xs text-gray-500 flex items-center gap-2 flex-wrap">
            <span>{getAssetTypeLabel(asset?.asset_type)}</span>
            {asset?.fire_rating && (
              <>
                <span className="text-gray-300">•</span>
                <span className="text-orange-600 font-medium">
                  {asset?.fire_rating}
                </span>
              </>
            )}
            {asset?.zone && (
              <>
                <span className="text-gray-300">•</span>
                <span>Zone: {asset?.zone}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
          {!asset?.survey_id && (
            <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full border border-gray-200">
              Not surveyed
            </span>
          )}
          {enriched?.defects?.length > 0 && (
            <span className="flex items-center gap-1 text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-medium">
              <AlertTriangle className="h-2.5 w-2.5" />
              {enriched?.defects?.length} defect
              {enriched?.defects?.length !== 1 ? "s" : ""}
            </span>
          )}
          {open ? (
            <ChevronDown className="h-4 w-4 text-gray-600" />
          ) : (
            <ChevronRight className="h-4 w-4 text-gray-600" />
          )}
        </div>
      </button>

      {open && (
        <div className="border-t border-gray-200 divide-y divide-gray-100">
          <div className="p-4 sm:p-5">
            <div className="text-md uppercase tracking-wider text-gray-600 font-semibold mb-3">
              Asset Details
            </div>
            <table className="w-full text-xs border-collapse">
              <tbody>
                {asset?.asset_reference && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">
                      Asset Reference Code
                    </td>
                    <td className="text-gray-900 font-medium py-1">
                      {asset?.asset_reference}
                    </td>
                  </tr>
                )}
                {asset?.asset_type && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">
                      Asset Type
                    </td>
                    <td className="text-gray-900 font-medium py-1">
                      {asset?.asset_type}
                    </td>
                  </tr>
                )}
                {asset?.floor_name && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">
                      Floor Name
                    </td>
                    <td className="text-gray-900 font-medium py-1">
                      {asset?.floor_name}
                    </td>
                  </tr>
                )}
                {asset?.floor_number > 0 && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">
                      Floor Number
                    </td>
                    <td className="text-gray-900 font-medium py-1">
                      {asset?.floor_number}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {asset?.survey_id ? (
            <>
              {/* ── Asset photo strip ── */}
              {assetPhotos?.length > 0 && (
                <div className="p-4">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-2 flex items-center gap-1">
                    <ImageIcon className="h-3 w-3" /> Asset Photos
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {assetPhotos?.map((photo) => (
                      <a
                        key={photo?.id}
                        href={photo?.photo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-24 w-24 shrink-0 overflow-hidden rounded-md border border-gray-200 transition-all hover:ring-2 ring-blue-400 sm:h-28 sm:w-28"
                      >
                        <img
                          src={photo?.photo_url}
                          alt={photo?.caption || "Asset photo"}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Condition grid ── */}
              {conditionFields?.length > 0 && (
                <div className="p-4">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-3">
                    Component Conditions
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    {conditionFields?.map((f) => (
                      <div
                        key={f?.label}
                        className="bg-gray-50 rounded-md px-3 py-2 border border-gray-100"
                      >
                        <div className="text-[10px] text-gray-500 mb-1">
                          {f?.label}
                        </div>
                        <ConditionBadge value={f?.value ?? null} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Gap measurements ── */}
              {hasGaps && (
                <div className="px-4 py-3">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-2">
                    Gap Measurements (mm)
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { label: "Head", value: asset?.gap_head_mm },
                      { label: "Left", value: asset?.gap_left_mm },
                      { label: "Right", value: asset?.gap_right_mm },
                      { label: "Bottom", value: asset?.gap_bottom_mm },
                    ].map((g) => (
                      <div
                        key={g?.label}
                        className="flex items-center gap-1.5 bg-blue-50 border border-blue-100 rounded-md px-3 py-1.5"
                      >
                        <span className="text-[10px] text-blue-500 font-medium">
                          {g?.label}
                        </span>
                        <span className="text-sm font-bold text-blue-800 tabular-nums">
                          {g?.value ?? "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Defects ── */}
              {enriched?.defects?.length > 0 && (
                <div className="p-4">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-3 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 text-red-500" />
                    Defects Found ({enriched?.defects?.length})
                  </div>
                  <div className="space-y-3">
                    {enriched?.defects?.map((defect, di) => (
                      <DefectCard
                        key={defect?.id}
                        defect={defect}
                        defectIndex={di}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* ── Notes ── */}
              {asset?.overall_notes && (
                <div className="px-4 py-3 bg-amber-50">
                  <div className="text-[10px] uppercase tracking-wider text-amber-600 font-semibold mb-1">
                    Surveyor Notes
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {asset?.overall_notes}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="px-4 py-6 text-center text-xs text-gray-600">
              This asset has not been surveyed yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function BuildingSurveyReport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  // openAssets tracks which asset accordions are open — keyed by asset_id
  const [openAssets, setOpenAssets] = useState<Record<string, boolean>>({});
  // Refs so SOR links can scroll to & open asset sections
  const assetRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const { isAdmin, isFinance } = useAuth();
  const canManage = isAdmin || isFinance;

  const checklistMap = STANDARD_CHECKLISTS.reduce(
    (acc, checklist) => {
      checklist.items.forEach((item) => {
        acc[item.id] = item.label;
      });
      return acc;
    },
    {} as Record<string, any>,
  );

  const { data: report, isLoading } = useQuery({
    queryKey: ["building-survey-report", id],
    queryFn: async () => {
      const data = await getBuildingSurveyReport(id!);

      const survey = {
        ...(data?.survey || data),
        survey_date:
          data?.survey_date ||
          data?.survey?.survey_date ||
          data?.survey?.date ||
          null,
        status: data?.status || data?.survey?.status || "draft",
        has_active_quotation:
          data?.has_active_quotation ||
          data?.survey?.has_active_quotation ||
          false,
        buildings: {
          name: data?.building_name || data?.survey?.buildings?.name || "",
          address:
            data?.building_address || data?.survey?.buildings?.address || "",
        },
        customers: {
          name: data?.customer?.name || null,
          account_reference: data?.customer?.account_reference || null,
          contact_email: data?.customer?.primary_contact_email || null,
          contact_phone: data?.customer?.phone || null,
          company_reg_number: data?.customer?.company_reg_number || null,
          website: data?.customer?.website || null,
          vat_number: data?.customer?.vat_number || null,
          address: data?.customer?.address || null,
          company_logo: data?.customer?.company_logo || null,
        },
      };

      const surveyor =
        data?.surveyor ||
        (data?.surveyor_name
          ? { full_name: data?.surveyor_name, email: null }
          : null);
      const surveyId = data?.survey_results[0]?.survey_id;

      const rawAssetResults: any[] =
        data?.asset_results || data?.assetResults || data?.survey_results || [];
      const assetResults: AssetSurveyResult[] = rawAssetResults.map(
        (a: any) => ({
          ...a,
          survey_status: a?.survey_status ?? a?.status ?? null,
          defects: Array.isArray(a?.defects) ? a?.defects : [],
          photos: Array.isArray(a?.photos) ? a?.photos : [],
        }),
      );

      const floors =
        Array.isArray(data?.floors) && data?.floors?.length > 0
          ? data?.floors
          : Array.from(
              new Map(
                assetResults.map((a) => [
                  `${a?.floor_number}-${a?.floor_name}`,
                  {
                    id: `${a?.floor_number}-${a?.floor_name}`,
                    name: a?.floor_name || "Unknown Floor",
                    floor_number: a?.floor_number,
                  },
                ]),
              ).values(),
            );

      assetResults.sort((a, b) => {
        if (a?.floor_number !== b.floor_number)
          return a?.floor_number - b.floor_number;
        return a?.asset_reference?.localeCompare(b.asset_reference);
      });

      const totalAssets = assetResults.length;
      const surveyedAssets = assetResults.filter((a) => a?.survey_id).length;
      const totalDefects = assetResults.reduce(
        (acc, a) => acc + a?.defects?.length,
        0,
      );
      const criticalDefects = assetResults.reduce(
        (acc, a) =>
          acc +
          a?.defects?.filter((d: any) => d.severity === "critical").length,
        0,
      );
      const majorDefects = assetResults.reduce(
        (acc, a) =>
          acc + a?.defects?.filter((d: any) => d.severity === "major").length,
        0,
      );
      const minorDefects = assetResults.reduce(
        (acc, a) =>
          acc + a?.defects?.filter((d: any) => d.severity === "minor").length,
        0,
      );

      return {
        survey,
        surveyor,
        floors,
        assetResults,
        surveyId,
        stats: data?.stats || {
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
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const surveyIds =
    report?.assetResults?.map((a) => a?.survey_id).filter(Boolean) || [];

  const { data: aiResults } = useQuery({
    queryKey: ["ai-survey-results", surveyIds],
    queryFn: async () => {
      const results = await Promise.all(
        surveyIds.map((sid) => fetchAiSurveyResults(sid!)),
      );
      return results.flat();
    },
    enabled: surveyIds.length > 0,
  });

  const enrichedAssetResults = (report?.assetResults || []).map((asset) => ({
    ...asset,
    defects: (asset?.defects || []).map((d: any) => {
      const itemId = d?.item;
      const label = checklistMap[itemId] || itemId;
      const aiItem = (aiResults || []).find(
        (ai: any) =>
          ai?.checklist_item === label || ai?.checklist_item === itemId,
      );
      return {
        id: `${d?.checklist}-${d.item}`,
        defect_name: label,
        sor: aiItem?.sor || [],
        rectification: aiItem?.rectification || [],
        image: aiItem?.image_url || null,
      };
    }),
  }));

  const handleExportExcel = async () => {
    setDownloading(true);
    try {
      if (!report?.survey?.building) return;
      await downloadBuildingSurveyReportXlsx(report?.survey?.building);
      setDownloading(false);
    } catch (err) {
      setDownloading(false);
      console.error(err);
    }
  };

  const handlePrintPDF = async () => {
    setDownloading(true);
    try {
      if (!report?.survey?.building) return;
      await downloadBuildingSurveyReportPdf(report?.survey?.id);
      setDownloading(false);
    } catch (err) {
      setDownloading(false);
      console.error(err);
    }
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
          <Button onClick={() => navigate("/surveys")} className="mt-4">
            Back to Surveys
          </Button>
        </div>
      </AppLayout>
    );
  }

  const customer = report?.survey?.customers;
  const stats = report?.stats;
  return (
    <AppLayout>
      <div className="space-y-5 mx-auto pb-12">
        {/* ── Top action bar (hidden in print) ── */}
        <div className="flex flex-col gap-4 print:hidden xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/surveys")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <FileText className="h-5 w-5 text-gray-500" />
            <h1 className="text-lg font-bold text-gray-900">Survey Report</h1>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handlePrintPDF}
            >
              <Printer className="h-4 w-4 mr-1.5" /> PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handleExportExcel}
            >
              <Download className="h-4 w-4 mr-1.5" /> Excel
            </Button>
            {canManage &&
              !report?.survey?.has_active_quotation &&
              report?.survey?.status !== "work_order_created" && (
                <Button size="sm" className="w-full" asChild>
                  <Link to={`/quotations/generate/${id}`}>
                    <Receipt className="h-4 w-4 mr-1.5" /> Generate Quotation
                  </Link>
                </Button>
              )}
            {downloading && (
              <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/30 backdrop-blur-md">
                <Loader2 className="h-8 w-8 animate-spin" />
                <p className="text-md mt-3">Preparing your report...</p>
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            HEADER CARD: Logo (left) | Contact info + Building/Survey (right)
        ══════════════════════════════════════════════════════════════════ */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4">
            {customer?.company_logo ? (
              <img
                src={customer?.company_logo}
                alt={customer?.name || "Customer logo"}
                className="max-w-[100px] max-h-[72px] object-contain"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center">
                <Building2 className="h-6 w-6 text-gray-600" />
              </div>
            )}
          </div>
          <div className="flex flex-col divide-y divide-gray-200 lg:flex-row lg:divide-x lg:divide-y-0">
            {/* RIGHT — two columns: contact info | building + survey */}
            <div className="grid flex-1 grid-cols-1 divide-y divide-gray-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              {/* Contact details */}
              <div className="p-4 sm:p-5">
                <div className="text-md uppercase tracking-wider text-gray-600 font-semibold mb-3">
                  Contact Details
                </div>
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    {customer?.name && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Name
                        </td>
                        <td className="text-gray-900 font-medium py-1">
                          {customer?.name}
                        </td>
                      </tr>
                    )}
                    {customer?.account_reference && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Account Reference
                        </td>
                        <td className="text-gray-800 py-1">
                          {customer?.account_reference}
                        </td>
                      </tr>
                    )}
                    {customer?.company_reg_number && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Registration Number
                        </td>
                        <td className="text-gray-800 py-1">
                          {customer?.company_reg_number}
                        </td>
                      </tr>
                    )}
                    {customer?.website && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Website
                        </td>
                        <td className="text-blue-800 py-1">
                          <a href={customer?.website}>{customer?.website}</a>
                        </td>
                      </tr>
                    )}
                    {customer?.vat_number && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          VAT Number
                        </td>
                        <td className="text-gray-800 py-1">
                          {customer?.vat_number}
                        </td>
                      </tr>
                    )}
                    {customer?.contact_email && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Email
                        </td>
                        <td className="text-gray-800 py-1">
                          {customer?.contact_email}
                        </td>
                      </tr>
                    )}
                    {customer?.contact_phone && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Phone
                        </td>
                        <td className="text-gray-800 py-1">
                          {customer?.contact_phone}
                        </td>
                      </tr>
                    )}
                    {customer?.address && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Address
                        </td>
                        <td className="text-gray-800 py-1 leading-relaxed">
                          {customer?.address}
                        </td>
                      </tr>
                    )}
                    {/* Divider before building */}
                    <tr>
                      <td colSpan={2} className="pt-3 pb-1">
                        <div className="text-md uppercase tracking-wider text-gray-600 font-semibold">
                          Building
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">
                        Name
                      </td>
                      <td className="text-gray-900 font-medium py-1">
                        {report?.survey?.buildings.name || "—"}
                      </td>
                    </tr>
                    {report?.survey?.buildings.address && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Address
                        </td>
                        <td className="text-gray-800 py-1 leading-relaxed">
                          {report?.survey?.buildings.address}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Survey details */}
              <div className="p-4 sm:p-5">
                <div className="text-[10px] uppercase tracking-wider text-gray-600 font-semibold mb-3">
                  Survey Details
                </div>
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">
                        Survey Id
                      </td>
                      <td className="text-gray-800 py-1 font-mono">
                        {report?.surveyId}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">
                        Report Id
                      </td>
                      <td className="text-gray-800 py-1 font-mono">{id}</td>
                    </tr>
                    {report?.survey?.survey_date && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Date
                        </td>
                        <td className="text-gray-800 py-1">
                          {format(
                            new Date(report?.survey?.survey_date),
                            "dd MMM yyyy",
                          )}
                        </td>
                      </tr>
                    )}
                    {(report?.surveyor?.full_name ||
                      report?.surveyor?.email) && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">
                          Surveyor
                        </td>
                        <td className="text-gray-800 py-1">
                          {report?.surveyor?.full_name ||
                            report?.surveyor?.email}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">
                        Status
                      </td>
                      <td className="py-1.5">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                            report?.survey?.status === "completed"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {(report?.survey?.status || "").replaceAll("_", " ")}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        {/* ══════════════════════════════════════════════════════
            KEY SUMMARY
        ══════════════════════════════════════════════════════ */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="text-xs font-bold text-gray-700 uppercase tracking-widest">
              Key Summary
            </h2>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-gray-100 py-2 sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
            {[
              {
                label: "Total Assets",
                value: stats?.totalAssets,
                color: "text-gray-800",
                sub: null,
              },
              {
                label: "Surveyed",
                value: stats?.surveyedAssets,
                color: "text-gray-800",
                sub: null,
              },
              {
                label: "Total Defects",
                value: stats?.totalDefects,
                color: "text-gray-800",
                sub: null,
              },
              {
                label: "Critical",
                value: stats?.criticalDefects,
                color: "text-red-500",
                sub: null,
              },
              {
                label: "Major",
                value: stats?.majorDefects,
                color: "text-orange-500",
                sub: null,
              },
              {
                label: "Minor",
                value: stats?.minorDefects,
                color: "text-yellow-500",
                sub: null,
              },
            ].map((s) => (
              <div
                key={s?.label}
                className="flex flex-col items-center gap-0.5 px-3 py-4"
              >
                <span
                  className={`text-2xl font-bold tabular-nums leading-none ${s?.color}`}
                >
                  {s?.value}
                </span>
                {s?.sub && (
                  <span className="text-[10px] font-semibold text-emerald-500 leading-none">
                    {s?.sub}
                  </span>
                )}
                <span className="text-[10px] text-gray-600 text-center leading-tight mt-0.5">
                  {s?.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        {/* ══════════════════════════════════════════════════════════════════
            PER-FLOOR ASSET ACCORDIONS
        ══════════════════════════════════════════════════════════════════ */}
        {report?.floors?.map((floor) => {
          const floorAssets = report?.assetResults.filter(
            (a) => a?.floor_name === floor.name,
          );
          if (floorAssets?.length === 0) return null;

          return (
            <div key={floor.id} className="space-y-2">
              {/* Floor label */}
              <div className="flex items-center gap-2 py-1">
                <span className="text-sm font-semibold text-gray-900">
                  {floor.name || "Assets"}
                </span>
                <span className="text-xs text-gray-500">
                  ({floorAssets.length} assets)
                </span>
              </div>

              {/* Asset cards */}
              <div className="space-y-2">
                {floorAssets?.map((asset) => {
                  const enriched =
                    enrichedAssetResults?.find(
                      (a) => a?.asset_id === asset?.asset_id,
                    ) || asset;
                  return (
                    <AssetAccordion
                      key={asset?.asset_id}
                      asset={asset}
                      enriched={enriched as AssetSurveyResult}
                      assetRef={{
                        current: assetRefs?.current[asset?.asset_id] || null,
                      }}
                      isOpen={!!openAssets[asset?.asset_id]}
                      onToggle={() =>
                        setOpenAssets((prev) => ({
                          ...prev,
                          [asset?.asset_id]: !prev[asset?.asset_id],
                        }))
                      }
                    />
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="text-xs font-bold text-gray-700 uppercase tracking-widest">
              Signature
            </h2>
          </div>

          <div className="space-y-6">
            <label className="flex p-3 items-center gap-2 text-sm text-gray-600">
              I am the responsible person and confirm that the survey is
              accurate and complete.
            </label>
            {report?.survey?.signature && (
              <div className="rounded-md p-4">
                <img
                  src={report?.survey?.signature}
                  alt="Survey signature"
                  className="max-w-[200px] max-h-[120px] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
