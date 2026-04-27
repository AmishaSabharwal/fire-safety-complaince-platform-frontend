import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { downloadBuildingSurveyReportPdf, downloadBuildingSurveyReportXlsx, fetchAiSurveyResults, getBuildingSurveyReport } from "@/services/surveys";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { ArrowLeft, AlertTriangle, Receipt, FileText, Download, Printer, ChevronDown, ChevronRight, Building2, Hash, Image as ImageIcon, Wrench, ClipboardList } from "lucide-react";
import { format } from "date-fns";
import { getAssetTypeLabel } from "@/lib/assetTypes";
import { STANDARD_CHECKLISTS } from "@/lib/inspectionChecklists";
import { useState, useRef } from "react";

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
  else if (lower.includes("poor") || lower.includes("damaged") || lower.includes("missing"))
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
  console.log(defect)
  return (
    <div className="border border-red-200 rounded-lg overflow-hidden bg-white" id={`defect-${defect?.id}`}>
      {/* Defect header */}
      <button
        className="w-full flex items-center gap-3 px-4 py-2.5 bg-red-50 hover:bg-red-100 transition-colors text-left"
        onClick={() => setOpen((p) => !p)}
      >
        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold shrink-0">
          {defectIndex + 1}
        </span>
        <span className="flex-1 text-sm font-medium text-red-800">{defect?.defect_name || "Unnamed Defect"}</span>
        <span className="text-[10px] font-mono text-red-400 bg-red-100 px-1.5 py-0.5 rounded border border-red-200">
          {defect?.id}
        </span>
        {open ? <ChevronDown className="h-3.5 w-3.5 text-red-400 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 text-red-400 shrink-0" />}
      </button>

      {open && (
        <div className="divide-y divide-gray-100">
          {/* Defect photos */}
          {(defect?.image || (defect?.rectification?.length > 0)) && (
            <div className="p-3 flex gap-4 items-start">

              {/* LEFT: Rectification */}
              {defect?.rectification?.length > 0 && (
                <div className="flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-2 flex items-center gap-1">
                    <Wrench className="h-3 w-3" /> Rectification
                  </div>

                  <ul className="space-y-1">
                    {defect.rectification.map((r, ri) => (
                      <li key={ri} className="flex items-start gap-2 text-xs text-gray-700">
                        <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* RIGHT: Image */}
              {defect?.image && (
                <div className="shrink-0">
                  <a
                    href={defect.image}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-28 h-28 rounded-md overflow-hidden border border-gray-200 hover:ring-2 ring-blue-400 transition-all"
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
          {/* SOR table for this defect */}
          {defect?.sor && defect?.sor?.length > 0 && (
            <div className="p-3">
              <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-2 flex items-center gap-1">
                <ClipboardList className="h-3 w-3" /> SOR
              </div>
              <div className="rounded-md overflow-hidden border border-gray-200">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600 text-[10px] uppercase tracking-wider">
                      <th className="px-2 py-1.5 text-left font-semibold w-20">Code</th>
                      <th className="px-2 py-1.5 text-left font-semibold">Description</th>
                      <th className="px-2 py-1.5 text-left font-semibold w-24">Category</th>
                      <th className="px-2 py-1.5 text-right font-semibold w-16">Price</th>
                      <th className="px-2 py-1.5 text-left font-semibold w-14">Unit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {defect?.sor?.map((sor, si) => (
                      <tr key={si} className="bg-white hover:bg-gray-50 transition-colors">
                        <td className="px-2 py-1.5 font-mono text-gray-600">{sor?.sor_code}</td>
                        <td className="px-2 py-1.5 text-gray-800">{sor?.short_description || sor?.description}</td>
                        <td className="px-2 py-1.5 text-gray-600">{sor?.category?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</td>
                        <td className="px-2 py-1.5 text-right text-gray-800 font-medium">£{sor?.price}</td>
                        <td className="px-2 py-1.5 text-gray-500">{sor?.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
    asset?.gap_head_mm || asset?.gap_left_mm || asset?.gap_right_mm || asset?.gap_bottom_mm;

  // Asset-level photos (not matched to specific defect)
  const assetPhotos = asset?.photos.filter(
    (p) => !p?.component || enriched?.defects?.every(
      (d) => !p?.component?.toLowerCase().includes((d.defect_name || "").toLowerCase().substring(0, 8))
    )
  );

  return (
    <div
      ref={assetRef}
      id={`asset-${asset?.asset_id}`}
      className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm"
    >
      {/* Asset header */}
      <button
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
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
          <div className="text-sm font-semibold text-gray-900">{asset?.asset_reference}</div>
          <div className="text-xs text-gray-500 flex items-center gap-2 flex-wrap">
            <span>{getAssetTypeLabel(asset?.asset_type)}</span>
            {asset?.fire_rating && (
              <>
                <span className="text-gray-300">•</span>
                <span className="text-orange-600 font-medium">{asset?.fire_rating}</span>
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

        <div className="flex items-center gap-2 shrink-0">
          {!asset?.survey_id && (
            <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full border border-gray-200">
              Not surveyed
            </span>
          )}
          {enriched?.defects?.length > 0 && (
            <span className="flex items-center gap-1 text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-medium">
              <AlertTriangle className="h-2.5 w-2.5" />
              {enriched?.defects?.length} defect{enriched?.defects?.length !== 1 ? "s" : ""}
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
          <div className="p-5">
            <div className="text-md uppercase tracking-wider text-gray-600 font-semibold mb-3">
              Asset Details
            </div>
            <table className="w-full text-xs border-collapse">
              <tbody>
                {asset?.asset_reference && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">Asset Reference Code</td>
                    <td className="text-gray-900 font-medium py-1">{asset?.asset_reference}</td>
                  </tr>
                )}
                {asset?.asset_type && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">Asset Type</td>
                    <td className="text-gray-900 font-medium py-1">{asset?.asset_type}</td>
                  </tr>
                )}
                {asset?.floor_name && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">Floor Name</td>
                    <td className="text-gray-900 font-medium py-1">{asset?.floor_name}</td>
                  </tr>
                )}
                {asset?.floor_number && (
                  <tr>
                    <td className="text-gray-600 py-1 pr-3 align-top">Floor Number</td>
                    <td className="text-gray-900 font-medium py-1">{asset?.floor_number}</td>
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
                        className="block w-28 h-28 rounded-md overflow-hidden border border-gray-200 hover:ring-2 ring-blue-400 transition-all shrink-0"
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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {conditionFields?.map((f) => (
                      <div key={f?.label} className="bg-gray-50 rounded-md px-3 py-2 border border-gray-100">
                        <div className="text-[10px] text-gray-500 mb-1">{f?.label}</div>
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
                        <span className="text-[10px] text-blue-500 font-medium">{g?.label}</span>
                        <span className="text-sm font-bold text-blue-800 tabular-nums">{g?.value ?? "—"}</span>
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
                  <p className="text-xs text-amber-900 leading-relaxed">{asset?.overall_notes}</p>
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

// ── SOR Summary accordion ────────────────────────────────────────────────────
function SORSummarySection({
  enrichedAssets,
  assetRefs,
  setOpenAssets,
}: {
  enrichedAssets: AssetSurveyResult[];
  assetRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  setOpenAssets: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}) {
  const [open, setOpen] = useState(false);
  // Collect all SOR lines across all assets & defects
  const allSorRows: Array<{
    assetRef: string;
    assetId: string;
    defectId: string;
    defectName: string;
    sor: NonNullable<AssetSurveyResult["defects"][0]["sor"]>[0];
  }> = [];

  for (const asset of enrichedAssets) {
    for (const defect of asset?.defects) {
      if (defect?.sor) {
        for (const sor of defect?.sor) {
          allSorRows?.push({
            assetRef: asset?.asset_reference,
            assetId: asset?.asset_id,
            defectId: defect?.id,
            defectName: defect?.defect_name,
            sor,
          });
        }
      }
    }
  }

  if (allSorRows?.length === 0) return null;

  const handleDefectClick = (assetId: string) => {
    // Scroll to the asset element
    const el = assetRefs?.current[assetId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // Open the asset accordion — we use the setOpenAssets lifted state
    setOpenAssets((prev) => ({ ...prev, [assetId]: true }));
  };

  const totalCost = allSorRows?.reduce((sum, row) => {
    const p = parseFloat(row?.sor?.price);
    return sum + (isNaN(p) ? 0 : p);
  }, 0);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
      {/* Header */}
      <button
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
        onClick={() => setOpen((p) => !p)}
      >
        <ClipboardList className="h-4 w-4 text-gray-500" />
        <span className="flex-1 text-sm font-semibold text-gray-900">
          SOR
        </span>
        <span className="text-xs text-gray-500 mr-2">{allSorRows?.length} items</span>
        {totalCost > 0 && (
          <span className="text-xs font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded border border-gray-200 mr-2">
            Est. £{totalCost?.toFixed(2)}
          </span>
        )}
        {open ? (
          <ChevronDown className="h-4 w-4 text-gray-600" />
        ) : (
          <ChevronRight className="h-4 w-4 text-gray-600" />
        )}
      </button>

      {open && (
        <div className="border-t border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-800 text-gray-100 text-[10px] uppercase tracking-wider">
                  <th className="px-3 py-2 text-left font-semibold w-24">Asset</th>
                  <th className="px-3 py-2 text-left font-semibold w-28">Defect ID</th>
                  <th className="px-3 py-2 text-left font-semibold w-24">SOR Code</th>
                  <th className="px-3 py-2 text-left font-semibold">Description</th>
                  <th className="px-3 py-2 text-left font-semibold w-28">Category</th>
                  <th className="px-3 py-2 text-right font-semibold w-16">Price</th>
                  <th className="px-3 py-2 text-left font-semibold w-14">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {allSorRows?.map((row, i) => (
                  <tr key={i} className="bg-white hover:bg-blue-50 transition-colors group">
                    <td className="px-3 py-2 font-medium text-gray-700">{row?.assetRef}</td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => handleDefectClick(row?.assetId)}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline font-mono group-hover:font-semibold transition-all"
                        title={`Go to: ${row?.defectName}`}
                      >
                        <Hash className="h-2.5 w-2.5" />
                        <span>{row?.defectId}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2 font-mono text-gray-600">{row?.sor?.sor_code}</td>
                    <td className="px-3 py-2 text-gray-800">{row?.sor?.short_description || row?.sor?.description}</td>
                    <td className="px-3 py-2 text-gray-600">{row?.sor?.category?.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</td>
                    <td className="px-3 py-2 text-right text-gray-800 font-medium">£{row?.sor?.price}</td>
                    <td className="px-3 py-2 text-gray-500">{row?.sor?.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalCost > 0 && (
            <div className="bg-white border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
                <ClipboardList className="h-3.5 w-3.5 text-[#3B1FA8]" />
                <h2 className="text-xs font-bold text-gray-700 uppercase tracking-widest">Cost Summary</h2>
              </div>
              <div className="p-5 grid justify-end gap-4">
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
                  <div className="w-9 h-9 rounded-lg bg-gray-200 flex items-center justify-center shrink-0">
                    <ClipboardList className="h-4 w-4 text-gray-500" />
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-500 font-medium leading-tight">Total Estimated Cost</div>
                    <div className="text-base font-bold text-gray-900 mt-0.5">£{totalCost.toFixed(2)}</div>
                  </div>
                </div>
                {/* <div className="flex items-center gap-3 bg-orange-50 rounded-xl px-4 py-3 border border-orange-100">
                <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                </div>
                <div>
                  <div className="text-[10px] text-orange-600 font-medium leading-tight">Major ({stats?.majorDefects})</div>
                  <div className="text-base font-bold text-orange-700 mt-0.5">£{majorCost.toFixed(2)}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-yellow-50 rounded-xl px-4 py-3 border border-yellow-100">
                <div className="w-9 h-9 rounded-full bg-yellow-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                </div>
                <div>
                  <div className="text-[10px] text-yellow-700 font-medium leading-tight">Minor ({stats?.minorDefects})</div>
                  <div className="text-base font-bold text-yellow-700 mt-0.5">£{minorCost.toFixed(2)}</div>
                </div>
              </div> */}
              </div>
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

  // openAssets tracks which asset accordions are open — keyed by asset_id
  const [openAssets, setOpenAssets] = useState<Record<string, boolean>>({});
  // Refs so SOR links can scroll to & open asset sections
  const assetRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const checklistMap = STANDARD_CHECKLISTS.reduce((acc, checklist) => {
    checklist.items.forEach((item) => {
      acc[item?.id] = item;
      acc[item?.label?.toLowerCase().trim()] = item;
    });
    return acc;
  }, {} as Record<string, any>);

  const { data: report, isLoading } = useQuery({
    queryKey: ["building-survey-report", id],
    queryFn: async () => {
      const data = await getBuildingSurveyReport(id!);

      const survey = {
        ...(data?.survey || data),
        survey_date: data?.survey_date || data?.survey?.survey_date || data?.survey?.date || null,
        status: data?.status || data?.survey?.status || "draft",
        buildings: {
          name: data?.building_name || data?.survey?.buildings?.name || "",
          address: data?.building_address || data?.survey?.buildings?.address || "",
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

      const surveyor = data?.surveyor || (
        data?.surveyor_name ? { full_name: data?.surveyor_name, email: null } : null
      );

      const rawAssetResults: any[] = data?.asset_results || data?.assetResults || data?.survey_results || [];
      const assetResults: AssetSurveyResult[] = rawAssetResults.map((a: any) => ({
        ...a,
        survey_status: a?.survey_status ?? a?.status ?? null,
        defects: Array.isArray(a?.defects) ? a?.defects : [],
        photos: Array.isArray(a?.photos) ? a?.photos : [],
      }));

      const floors = Array.isArray(data?.floors) && data?.floors?.length > 0
        ? data?.floors
        : Array.from(
          new Map(
            assetResults.map((a) => [
              `${a?.floor_number}-${a?.floor_name}`,
              { id: `${a?.floor_number}-${a?.floor_name}`, name: a?.floor_name || "Unknown Floor", floor_number: a?.floor_number ?? 0 },
            ])
          ).values()
        );

      assetResults.sort((a, b) => {
        if (a?.floor_number !== b.floor_number) return a?.floor_number - b.floor_number;
        return a?.asset_reference?.localeCompare(b.asset_reference);
      });

      const totalAssets = assetResults.length;
      const surveyedAssets = assetResults.filter((a) => a?.survey_id).length;
      const totalDefects = assetResults.reduce((acc, a) => acc + a?.defects?.length, 0);
      const criticalDefects = assetResults.reduce((acc, a) => acc + a?.defects?.filter((d: any) => d.severity === "critical").length, 0);
      const majorDefects = assetResults.reduce((acc, a) => acc + a?.defects?.filter((d: any) => d.severity === "major").length, 0);
      const minorDefects = assetResults.reduce((acc, a) => acc + a?.defects?.filter((d: any) => d.severity === "minor").length, 0);

      return {
        survey, surveyor, floors, assetResults,
        stats: data?.stats || { totalAssets, surveyedAssets, totalDefects, criticalDefects, majorDefects, minorDefects },
      };
    },
    enabled: !!id,
  });

  const surveyIds = report?.assetResults?.map((a) => a?.survey_id).filter(Boolean) || [];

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
    defects: (asset?.defects || []).map((d: any) => {
      // Find the full ChecklistItem definition by ID or lowercase label
      const checklistItem = checklistMap[d?.item] || checklistMap[(d?.item || "").toLowerCase().trim()] || {};

      const checklistId = checklistItem?.id || d?.item;
      const checklistLabel = (checklistItem?.label || "").toLowerCase().trim();

      // Find AI result using either the ID or the Label
      const aiItem = (aiResults || []).find((ai: any) => {
        const aiRef = String(ai?.checklist_item || "").toLowerCase().trim();
        return aiRef === checklistId.toLowerCase().trim() ||
          (checklistLabel && aiRef === checklistLabel) ||
          aiRef === String(d?.item || "").toLowerCase().trim();
      });

      return {
        id: `${d?.checklist}-${d.item}`,
        defect_name: checklistItem?.label || d?.item,
        sor: aiItem?.sor || [],
        rectification: aiItem?.rectification || [],
        image: aiItem?.image_url || null,
      };
    }),
  }));

  const handleExportExcel = async () => {
    if (!report?.survey?.building) return;
    await downloadBuildingSurveyReportXlsx(report?.survey?.building);
  };

  const handlePrintPDF = async () => {
    if (!report?.survey?.building) return;
    await downloadBuildingSurveyReportPdf(report?.survey?.id);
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

  const customer = report?.survey?.customers;
  const stats = report?.stats;
  return (
    <AppLayout>
      <div className="space-y-5 mx-auto pb-12">

        {/* ── Top action bar (hidden in print) ── */}
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/surveys")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <FileText className="h-5 w-5 text-gray-500" />
            <h1 className="text-lg font-bold text-gray-900">Survey Report</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePrintPDF}>
              <Printer className="h-4 w-4 mr-1.5" /> PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <Download className="h-4 w-4 mr-1.5" /> Excel
            </Button>
            <Button size="sm" asChild>
              <Link to={`/quotations/generate/${id}`}>
                <Receipt className="h-4 w-4 mr-1.5" /> Generate Quotation
              </Link>
            </Button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            HEADER CARD: Logo (left) | Contact info + Building/Survey (right)
        ══════════════════════════════════════════════════════════════════ */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="flex divide-x divide-gray-200">

            {/* LEFT — Logo only */}
            <div className="flex flex-col items-center justify-center gap-3 p-6 w-50 shrink-0 bg-gray-50">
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
              <span className="text-[10px] text-gray-600 uppercase tracking-wider">Client</span>
            </div>

            {/* RIGHT — two columns: contact info | building + survey */}
            <div className="flex-1 grid grid-cols-2 divide-x divide-gray-200">

              {/* Contact details */}
              <div className="p-5">
                <div className="text-md uppercase tracking-wider text-gray-600 font-semibold mb-3">
                  Contact Details
                </div>
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    {customer?.name && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Name</td>
                        <td className="text-gray-900 font-medium py-1">{customer?.name}</td>
                      </tr>
                    )}
                    {customer?.account_reference && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Account Reference</td>
                        <td className="text-gray-800 py-1">{customer?.account_reference}</td>
                      </tr>
                    )}
                    {customer?.company_reg_number && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Registration Number</td>
                        <td className="text-gray-800 py-1">{customer?.company_reg_number}</td>
                      </tr>
                    )}
                    {customer?.website && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Website</td>
                        <td className="text-blue-800 py-1"><a href={customer?.website}>{customer?.website}</a></td>
                      </tr>
                    )}
                    {customer?.vat_number && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">VAT Number</td>
                        <td className="text-gray-800 py-1">{customer?.vat_number}</td>
                      </tr>
                    )}
                    {customer?.contact_email && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Email</td>
                        <td className="text-gray-800 py-1">{customer?.contact_email}</td>
                      </tr>
                    )}
                    {customer?.contact_phone && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Phone</td>
                        <td className="text-gray-800 py-1">{customer?.contact_phone}</td>
                      </tr>
                    )}
                    {customer?.address && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Address</td>
                        <td className="text-gray-800 py-1 leading-relaxed">{customer?.address}</td>
                      </tr>
                    )}
                    {/* Divider before building */}
                    <tr><td colSpan={2} className="pt-3 pb-1">
                      <div className="text-md uppercase tracking-wider text-gray-600 font-semibold">Building</div>
                    </td></tr>
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">Name</td>
                      <td className="text-gray-900 font-medium py-1">{report?.survey?.buildings.name || "—"}</td>
                    </tr>
                    {report?.survey?.buildings.address && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Address</td>
                        <td className="text-gray-800 py-1 leading-relaxed">{report?.survey?.buildings.address}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Survey details */}
              <div className="p-5">
                <div className="text-[10px] uppercase tracking-wider text-gray-600 font-semibold mb-3">
                  Survey Details
                </div>
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">Report Id</td>
                      <td className="text-gray-800 py-1 font-mono">{id}</td>
                    </tr>
                    {report?.survey?.survey_date && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Date</td>
                        <td className="text-gray-800 py-1">
                          {format(new Date(report?.survey?.survey_date), "dd MMM yyyy")}
                        </td>
                      </tr>
                    )}
                    {(report?.surveyor?.full_name || report?.surveyor?.email) && (
                      <tr>
                        <td className="text-gray-600 py-1 pr-3 align-top">Surveyor</td>
                        <td className="text-gray-800 py-1">
                          {report?.surveyor?.full_name || report?.surveyor?.email}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="text-gray-600 py-1 pr-3 align-top">Status</td>
                      <td className="py-1.5">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase tracking-wider ${report?.survey?.status === "completed"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}>
                          {report?.survey?.status}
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
            <h2 className="text-xs font-bold text-gray-700 uppercase tracking-widest">Key Summary</h2>
          </div>
          <div className="grid grid-cols-6 divide-x divide-gray-100 py-4">
            {[
              { label: "Total Assets", value: stats?.totalAssets, color: "text-gray-800", sub: null },
              { label: "Surveyed", value: stats?.surveyedAssets, color: "text-gray-800", sub: null },
              { label: "Total Defects", value: stats?.totalDefects, color: "text-gray-800", sub: null },
              { label: "Critical", value: stats?.criticalDefects, color: "text-red-500", sub: null },
              { label: "Major", value: stats?.majorDefects, color: "text-orange-500", sub: null },
              { label: "Minor", value: stats?.minorDefects, color: "text-yellow-500", sub: null },
            ].map((s) => (
              <div key={s?.label} className="flex flex-col items-center px-2 py-1 gap-0.5">
                <span className={`text-2xl font-bold tabular-nums leading-none ${s?.color}`}>{s?.value}</span>
                {s?.sub && <span className="text-[10px] font-semibold text-emerald-500 leading-none">{s?.sub}</span>}
                <span className="text-[10px] text-gray-600 text-center leading-tight mt-0.5">{s?.label}</span>
              </div>
            ))}
          </div>
        </div>
        {/* ══════════════════════════════════════════════════════════════════
            PER-FLOOR ASSET ACCORDIONS
        ══════════════════════════════════════════════════════════════════ */}
        {report?.floors?.map((floor) => {
          const floorAssets = report?.assetResults.filter((a) => a?.floor_name === floor.name);
          if (floorAssets?.length === 0) return null;

          return (
            <div key={floor.id} className="space-y-2">
              {/* Floor label */}
              <div className="flex items-center gap-2 py-1">
                Assets
              </div>

              {/* Asset cards */}
              <div className="space-y-2">
                {floorAssets?.map((asset) => {
                  const enriched = enrichedAssetResults?.find((a) => a?.asset_id === asset?.asset_id) || asset;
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

        {/* ══════════════════════════════════════════════════════════════════
            SOR SUMMARY — with clickable defect IDs
        ══════════════════════════════════════════════════════════════════ */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 py-1">
            Attached SOR
          </div>
          <SORSummarySection
            enrichedAssets={enrichedAssetResults as AssetSurveyResult[]}
            assetRefs={assetRefs}
            setOpenAssets={setOpenAssets}
          />

        </div>

      </div>
    </AppLayout>
  );
}