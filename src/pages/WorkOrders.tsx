import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  User,
  FileText,
  Building2,
  MapPin,
  Search,
  LayoutList,
  LayoutGrid,
  ChevronRight,
  Camera,
  Zap,
  Flame,
  Wind,
  Bell,
  ClipboardCheck,
  Globe,
  Hash,
  Layers,
  Mail,
  Phone,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { getAsset } from "@/services/assets";
import { getBuilding } from "@/services/buildings";
import { getCustomer } from "@/services/customers";
import { getWorkOrder } from "@/services/workOrders";

function titleCase(value: any) {
  const s = String(value || "")
    .replace(/_/g, " ")
    .trim();
  if (!s) return "";
  return s
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");
}

function normalizeText(value: any) {
  return String(value || "").toLowerCase();
}

function assetIconType(assetType: any) {
  const t = normalizeText(assetType);
  if (t.includes("sprink")) return "zap";
  if (t.includes("hose")) return "flame";
  if (t.includes("extinguish")) return "wind";
  if (t.includes("alarm") || t.includes("panel")) return "bell";
  return "camera";
}

function assetStatusFromDefects(defects: any[]) {
  const severities = (defects || []).map((d) => titleCase(d?.severity));
  if (severities.some((s) => s === "Critical")) return "Critical";
  if (severities.some((s) => s === "Minor")) return "Minor";
  return "Operational";
}

// ─── Static Data ─────────────────────────────────────────────────────────────

const customerInfo = {
  name: "Avengers",
  status: "Active",
  type: "Commercial",
  ref: "ACC-001",
  companyNumber: "Co. #123456789",
  website: "Website",
  contact: {
    primary: "John Smith",
    email: "shubhamshrivastav+100@crossml.com",
    phone: "+442012345678",
    address: "123 main street london",
  },
};

const buildingInfo = {
  name: "demowing1",
  address: "VIP road, Kharar",
  reference: "BLD-001",
  floors: 1,
};

const workOrderSummary = {
  woNumber: "WO-2024-1059",
  date: "20 May 2024",
  status: "In Progress",
  priority: "Medium",
};

// ─── Helper Components ────────────────────────────────────────────────────────

const AssetIcon = ({ type, status }: { type: string; status: string }) => {
  const colorMap: Record<string, string> = {
    Critical: "bg-red-100 text-red-600",
    Minor: "bg-amber-100 text-amber-600",
    Operational: "bg-green-100 text-green-600",
  };
  const icons: Record<string, React.ReactNode> = {
    camera: <Camera className="h-4 w-4" />,
    zap: <Zap className="h-4 w-4" />,
    flame: <Flame className="h-4 w-4" />,
    wind: <Wind className="h-4 w-4" />,
    bell: <Bell className="h-4 w-4" />,
  };
  return (
    <div
      className={`h-9 w-9 rounded-full flex items-center justify-center flex-shrink-0 ${colorMap[status]}`}
    >
      {icons[type]}
    </div>
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  const variants: Record<string, string> = {
    Critical: "bg-red-100 text-red-700 border-red-200",
    Minor: "bg-amber-100 text-amber-700 border-amber-200",
    Operational: "bg-green-100 text-green-700 border-green-200",
    Active: "bg-green-100 text-green-700 border-green-200",
    Open: "bg-red-100 text-red-700 border-red-200",
    Identified: "bg-amber-100 text-amber-700 border-amber-200",
    Completed: "bg-green-100 text-green-700 border-green-200",
    Verified: "bg-green-100 text-green-700 border-green-200",
    "In Progress": "bg-blue-100 text-blue-700 border-blue-200",
    Medium: "bg-amber-100 text-amber-700 border-amber-200",
    Commercial: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        variants[status] ?? "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {status}
    </span>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function WorkOrderOverview() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [activeAsset, setActiveAsset] = useState<string | null>(null);
  const [listView, setListView] = useState(true);
  const [assetSearch, setAssetSearch] = useState("");

  const { data: wo } = useQuery({
    queryKey: ["work-order-summary", id],
    queryFn: async () => {
      return await getWorkOrder(id!);
    },
    enabled: !!id,
  });

  const defects = (wo as any)?.defects || [];
  const declarations = (wo as any)?.declarations || [];

  const assetIds = useMemo(() => {
    const ids = new Set<string>();
    for (const defect of defects) {
      const assetId = defect?.asset;
      if (assetId) ids.add(String(assetId));
    }
    return Array.from(ids).sort();
  }, [defects]);

  const { data: woAssets = [], isLoading: isAssetsLoading } = useQuery({
    queryKey: ["work-order-assets", assetIds.join("|")],
    queryFn: async () => {
      return await Promise.all(assetIds.map((assetId) => getAsset(assetId)));
    },
    enabled: assetIds.length > 0,
  });

  const assetSummaries = useMemo(() => {
    return (woAssets || []).map((asset: any) => {
      const assetDefects = defects.filter(
        (d: any) => String(d?.asset) === String(asset?.id),
      );
      return {
        id: String(asset?.id),
        reference:
          asset?.asset_reference || asset?.label || `ASSET-${asset?.id ?? ""}`,
        name: asset?.name || asset?.asset_reference || "Asset",
        icon: assetIconType(asset?.asset_type),
        status: assetStatusFromDefects(assetDefects),
        asset,
        defects: assetDefects,
      };
    });
  }, [woAssets, defects]);

  const filteredAssets = useMemo(() => {
    const q = normalizeText(assetSearch);
    if (!q) return assetSummaries;
    return assetSummaries.filter((a: any) => {
      return (
        normalizeText(a.reference).includes(q) ||
        normalizeText(a.name).includes(q)
      );
    });
  }, [assetSummaries, assetSearch]);

  useEffect(() => {
    if (!assetSummaries.length) {
      if (activeAsset !== null) setActiveAsset(null);
      return;
    }
    const exists =
      activeAsset && assetSummaries.some((a: any) => a.id === activeAsset);
    if (!exists) setActiveAsset(assetSummaries[0].id);
  }, [assetSummaries, activeAsset]);

  const selected = useMemo(() => {
    if (!activeAsset) return null;
    return assetSummaries.find((a: any) => a.id === activeAsset) || null;
  }, [assetSummaries, activeAsset]);

  const selectedDefects = useMemo(() => {
    if (!selected) return [];
    return selected.defects || [];
  }, [selected]);

  const selectedRectifications = useMemo(() => {
    if (!selected) return [];
    const rows: any[] = [];

    for (const defect of selectedDefects) {
      const status = titleCase(defect?.status);
      const when = defect?.created_at ? new Date(defect.created_at) : null;
      const rects = Array.isArray(defect?.rectification)
        ? defect.rectification
        : [];
      for (const rect of rects) {
        const action = String(rect || "").trim();
        if (!action) continue;
        rows.push({
          action,
          performedBy: "",
          date: when ? format(when, "dd MMM yyyy\nhh:mm a") : "",
          status: status || "Identified",
          notes: defect?.notes || "",
        });
      }
    }

    for (const defect of selectedDefects) {
      const defectId = String(defect?.id);
      const matchingDecls = (declarations || []).filter(
        (d: any) => String(d?.defect) === defectId,
      );
      const latest = matchingDecls.sort((a: any, b: any) => {
        const at = a?.signed_at ? new Date(a.signed_at).getTime() : 0;
        const bt = b?.signed_at ? new Date(b.signed_at).getTime() : 0;
        return bt - at;
      })[0];

      const status = titleCase(defect?.status);
      const isRectified =
        status === "Completed" || status === "Verified" || Boolean(latest);
      if (!isRectified) continue;

      const when = latest?.signed_at
        ? new Date(latest.signed_at)
        : defect?.created_at
          ? new Date(defect.created_at)
          : null;

      rows.push({
        action: defect?.component || defect?.description || "Rectification",
        performedBy: latest?.signed_name || "",
        date: when ? format(when, "dd MMM yyyy\nhh:mm a") : "",
        status: status || "Completed",
        notes: latest?.declaration_text || defect?.notes || "",
      });
    }
    const seen = new Set<string>();
    return rows.filter((r: any) => {
      const key = `${String(r?.action || "").trim()}|${String(r?.performedBy || "").trim()}|${String(r?.date || "").trim()}`;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [selected, selectedDefects, declarations]);

  const { data: customer } = useQuery({
    queryKey: ["work-order-summary-customer", wo?.customer],
    queryFn: async () => {
      return await getCustomer(String(wo!.customer));
    },
    enabled: !!wo?.customer,
  });

  const { data: building } = useQuery({
    queryKey: ["work-order-summary-building", wo?.building],
    queryFn: async () => {
      return await getBuilding(String(wo!.building));
    },
    enabled: !!wo?.building,
  });

  const customerDisplay = useMemo(() => {
    return {
      ...customerInfo,
      name: (wo as any)?.customer_name || customer?.name || customerInfo.name,
      status: customer?.contract_status
        ? titleCase(customer.contract_status)
        : customerInfo.status,
      type:
        customer?.industry_sector ||
        customer?.service_tier ||
        customerInfo.type,
      ref: customer?.account_reference || customerInfo.ref,
      contact: {
        ...customerInfo.contact,
        primary: customer?.primary_contact_name || customerInfo.contact.primary,
        email: customer?.primary_contact_email || customerInfo.contact.email,
        phone: customer?.primary_contact_phone || customerInfo.contact.phone,
        address:
          [customer?.address, customer?.city, customer?.postcode]
            .filter(Boolean)
            .join(", ") || customerInfo.contact.address,
      },
    };
  }, [wo, customer]);

  const buildingDisplay = useMemo(() => {
    return {
      ...buildingInfo,
      name: (wo as any)?.building_name || building?.name || buildingInfo.name,
      address: building?.address || buildingInfo.address,
      reference: (building as any)?.reference_code || buildingInfo.reference,
      floors: (building as any)?.total_floors ?? buildingInfo.floors,
    };
  }, [wo, building]);

  const workOrderSummaryDisplay = useMemo(() => {
    const createdAt = (wo as any)?.created_at
      ? new Date((wo as any).created_at)
      : null;
    return {
      ...workOrderSummary,
      woNumber: (wo as any)?.work_order_number || workOrderSummary.woNumber,
      date: createdAt
        ? format(createdAt, "dd MMM yyyy")
        : workOrderSummary.date,
      status: (wo as any)?.status
        ? titleCase((wo as any).status)
        : workOrderSummary.status,
      priority: (wo as any)?.priority
        ? titleCase((wo as any).priority)
        : workOrderSummary.priority,
    };
  }, [wo]);

  const hasGeneratedTasks = defects.length > 0;
  // Only treat a team as assigned when the `team` field is set.
  // `assigned_to` may be present even when no team is assigned, which would
  // incorrectly show the "arrow" state for every work order.
  const hasAssignedTeam = Boolean((wo as any)?.team);
  const showPlanArrow = hasGeneratedTasks && hasAssignedTeam;

  // If the work order is already fully set up (tasks generated + team assigned),
  // take users straight to the details page.
  useEffect(() => {
    if (!id) return;
    if (!showPlanArrow) return;
    navigate(`/work-orders/${encodeURIComponent(String(id))}/details`, {
      replace: true,
    });
  }, [id, navigate, showPlanArrow]);

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 p-6 font-sans">
        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Work Order Overview
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Review customer, building, asset and defect rectification details.
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => {
                const workOrderId = encodeURIComponent(String(id || ""));
                if (showPlanArrow)
                  navigate(`/work-orders/${workOrderId}/details`);
                else
                  navigate(
                    `/work-orders/plan-work-orders?workOrderId=${workOrderId}`,
                  );
              }}
              size={showPlanArrow ? "icon" : "default"}
              aria-label={showPlanArrow ? "View planned work order" : undefined}
              className={
                showPlanArrow
                  ? "h-10 w-10 bg-gray-900 hover:bg-gray-800 text-white"
                  : "bg-gray-900 hover:bg-gray-800 text-white gap-2"
              }
            >
              {showPlanArrow ? (
                <ChevronRight className="h-5 w-5" />
              ) : (
                <>
                  <Calendar className="h-4 w-4" />
                  Plan Work Order
                </>
              )}
            </Button>
            {/* <Button variant="outline" className="gap-2">
            <User className="h-4 w-4" />
            Assign Technician
          </Button>
          <Button variant="outline" className="gap-2">
            <FileText className="h-4 w-4" />
            Generate Report
          </Button> */}
          </div>
        </div>

        {/* ── Top Info Cards ── */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* 1. Customer Information */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-widest mb-3">
                Customer Information
              </p>

              {/* Name + badges */}
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-base font-bold text-gray-900">
                  {customerDisplay.name}
                </h2>
                <StatusBadge status={customerDisplay.status} />
                <StatusBadge status={customerDisplay.type} />
              </div>

              {/* Ref · Co. · Website */}
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 flex-wrap">
                <span className="flex items-center gap-1">
                  <Hash className="h-3 w-3" /> Ref: {customerDisplay.ref}
                </span>
                <span className="text-gray-300">•</span>
                <span>{customerDisplay.companyNumber}</span>
                <span className="text-gray-300">•</span>
                <button className="flex items-center gap-1 text-blue-600 hover:underline">
                  <Globe className="h-3 w-3" /> {customerDisplay.website}
                </button>
              </div>

              {/* Primary Contact */}
              <div className="border-t border-gray-100 pt-3 space-y-1.5">
                <p className="text-xs text-gray-400 mb-1.5">Primary Contact</p>
                <p className="text-sm font-semibold text-gray-800">
                  {customerDisplay.contact.primary}
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Mail className="h-3 w-3 text-gray-400 flex-shrink-0" />
                  {customerDisplay.contact.email}
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
                  {customerDisplay.contact.phone}
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-gray-400 flex-shrink-0" />
                  {customerDisplay.contact.address}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* 2. Building Information */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-widest mb-3">
                Building Information
              </p>
              <div className="flex items-start gap-3 mb-4">
                <div className="h-12 w-12 rounded-xl bg-sky-100 flex items-center justify-center flex-shrink-0">
                  <Building2 className="h-6 w-6 text-sky-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {buildingDisplay.name}
                  </h2>
                  <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 flex-shrink-0" />
                    {buildingDisplay.address}
                  </p>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Reference</p>
                  <p className="text-sm font-semibold text-gray-800 mt-0.5">
                    {buildingDisplay.reference}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Floors</p>
                  <p className="text-sm font-semibold text-gray-800 mt-0.5 flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-gray-400" />
                    {buildingDisplay.floors}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3. Work Order Summary */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-widest mb-3">
                Work Order Summary
              </p>
              <div className="flex items-start gap-3 mb-4">
                <div className="h-12 w-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <ClipboardCheck className="h-6 w-6 text-emerald-600" />
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-1 w-full">
                  <div>
                    <p className="text-xs text-gray-400">WO Number</p>
                    <p className="text-sm font-bold text-gray-900">
                      {workOrderSummaryDisplay.woNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Date</p>
                    <p className="text-sm font-bold text-gray-900">
                      {workOrderSummaryDisplay.date}
                    </p>
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Status</p>
                  <div className="mt-1">
                    <StatusBadge status={workOrderSummaryDisplay.status} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Priority</p>
                  <div className="mt-1">
                    <StatusBadge status={workOrderSummaryDisplay.priority} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Assets Section ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">Assets</h2>
              <p className="text-xs text-gray-500">
                Select an asset to view its defects and rectification details.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
                <Input
                  className="pl-8 h-9 text-sm w-52"
                  placeholder="Search assets..."
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[340px_1fr] gap-4">
            {/* ── Asset List Panel ── */}
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-0">
                <div className="divide-y divide-gray-100 overflow-y-auto max-h-[420px]">
                  {isAssetsLoading ? (
                    <div className="p-4 text-sm text-gray-500">
                      Loading assets…
                    </div>
                  ) : filteredAssets.length === 0 ? (
                    <div className="p-4 text-sm text-gray-500">
                      {(defects || []).length === 0
                        ? "No assets/defects linked to this work order."
                        : "No matching assets."}
                    </div>
                  ) : (
                    filteredAssets.map((asset: any) => (
                      <button
                        key={asset.id}
                        onClick={() => setActiveAsset(asset.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-gray-50 ${
                          activeAsset === asset.id
                            ? "bg-blue-50 border-l-4 border-l-blue-600"
                            : "border-l-4 border-l-transparent"
                        }`}
                      >
                        <AssetIcon type={asset.icon} status={asset.status} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800">
                            {asset.reference}
                          </p>
                          <p className="text-xs text-gray-500">{asset.name}</p>
                        </div>
                        <StatusBadge status={asset.status} />
                        <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* ── Asset Detail Panel ── */}
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-6">
                {isAssetsLoading ? (
                  <div className="text-sm text-gray-500">
                    Loading asset details…
                  </div>
                ) : assetSummaries.length === 0 ? (
                  <div className="text-sm text-gray-500">
                    No assets/defects linked to this work order.
                  </div>
                ) : (
                  <>
                    {/* Asset Header */}
                    <div className="flex items-start justify-between mb-5">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                          <Camera className="h-6 w-6 text-red-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">
                            {selected?.reference || "—"}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm text-gray-500">
                              {selected?.name || "—"}
                            </span>
                            <StatusBadge
                              status={selected?.status || "Operational"}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-x-10">
                        <div>
                          <p className="text-xs text-gray-400">Location</p>
                          <p className="text-sm font-medium text-gray-800 mt-0.5">
                            {selected?.asset?.floor_name ||
                              selected?.asset?.building_name ||
                              "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">
                            Installation Date
                          </p>
                          <p className="text-sm font-medium text-gray-800 mt-0.5">
                            {selected?.asset?.installation_date
                              ? format(
                                  new Date(selected.asset.installation_date),
                                  "dd MMM yyyy",
                                )
                              : "—"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Tabs */}
                    <Tabs defaultValue="defects">
                      <TabsList className="border-b border-gray-200 bg-transparent p-0 mb-5 h-auto w-full justify-start rounded-none">
                        <TabsTrigger
                          value="defects"
                          className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent bg-transparent px-4 pb-2.5 text-sm font-medium text-gray-500"
                        >
                          Defects ({selectedDefects.length})
                        </TabsTrigger>
                        <TabsTrigger
                          value="rectifications"
                          className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent bg-transparent px-4 pb-2.5 text-sm font-medium text-gray-500"
                        >
                          Rectifications ({selectedRectifications.length})
                        </TabsTrigger>
                      </TabsList>

                      {/* ── Defects Tab ── */}
                      <TabsContent value="defects" className="mt-0">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-semibold text-gray-800">
                            Identified Defects
                          </h4>
                          <span className="text-xs font-medium bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full border border-red-200">
                            {
                              selectedDefects.filter(
                                (d: any) =>
                                  titleCase(d?.severity) === "Critical",
                              ).length
                            }{" "}
                            Critical
                          </span>
                        </div>
                        <div className="rounded-lg border border-gray-200 overflow-hidden">
                          <div className="overflow-y-auto max-h-[280px]">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                                <tr>
                                  {[
                                    "Defect ID",
                                    "Description",
                                    "Severity",
                                    "Identified On",
                                    "Status",
                                  ].map((h) => (
                                    <th
                                      key={h}
                                      className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {selectedDefects.length === 0 ? (
                                  <tr>
                                    <td
                                      colSpan={5}
                                      className="px-4 py-8 text-center text-sm text-gray-500"
                                    >
                                      No defects for this asset.
                                    </td>
                                  </tr>
                                ) : (
                                  selectedDefects.map((d: any) => (
                                    <tr
                                      key={String(d?.id)}
                                      className="hover:bg-gray-50 transition-colors"
                                    >
                                      <td className="px-4 py-3.5 font-medium text-gray-800 max-w-[180px]">
                                        {String(
                                          d?.source_defect_id ||
                                            d?.defect_id ||
                                            d?.id ||
                                            "—",
                                        )}
                                      </td>
                                      <td className="px-4 py-3.5 text-gray-500 max-w-[220px]">
                                        {d.description}
                                      </td>
                                      <td className="px-4 py-3.5">
                                        <StatusBadge
                                          status={titleCase(d.severity)}
                                        />
                                      </td>
                                      <td className="px-4 py-3.5 text-gray-500 text-xs whitespace-pre-line">
                                        {d.created_at
                                          ? format(
                                              new Date(d.created_at),
                                              "dd MMM yyyy\nhh:mm a",
                                            )
                                          : "—"}
                                      </td>
                                      <td className="px-4 py-3.5">
                                        <StatusBadge
                                          status={titleCase(d.status)}
                                        />
                                      </td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </TabsContent>

                      {/* ── Rectifications Tab ── */}
                      <TabsContent value="rectifications" className="mt-0">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-gray-800">
                            Rectifications
                          </h4>
                        </div>
                        <div className="rounded-lg border border-gray-200 overflow-hidden">
                          <div className="overflow-y-auto max-h-[280px]">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                                <tr>
                                  {[
                                    "Rectification",
                                    "Performed By",
                                    "Date",
                                    "Status",
                                    "Notes",
                                  ].map((h) => (
                                    <th
                                      key={h}
                                      className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {selectedRectifications.length === 0 ? (
                                  <tr>
                                    <td
                                      colSpan={5}
                                      className="px-4 py-8 text-center text-sm text-gray-500"
                                    >
                                      No rectifications yet.
                                    </td>
                                  </tr>
                                ) : (
                                  selectedRectifications.map(
                                    (r: any, i: number) => (
                                      <tr
                                        key={`${r.action}-${i}`}
                                        className="hover:bg-gray-50 transition-colors"
                                      >
                                        <td className="px-4 py-3.5 font-medium text-gray-800 max-w-[200px]">
                                          {r.action}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-500">
                                          {r.performedBy}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-500 text-xs whitespace-pre-line">
                                          {r.date}
                                        </td>
                                        <td className="px-4 py-3.5">
                                          <StatusBadge status={r.status} />
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-500">
                                          {r.notes}
                                        </td>
                                      </tr>
                                    ),
                                  )
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
