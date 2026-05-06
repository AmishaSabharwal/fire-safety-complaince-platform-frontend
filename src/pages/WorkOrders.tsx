import { useState } from "react";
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

const assets = [
  { id: "SOR-1059", name: "Access Panel",      icon: "camera", status: "Critical"    },
  { id: "SPR-2044", name: "Sprinkler System",  icon: "zap",    status: "Minor"       },
  { id: "FHR-3001", name: "Fire Hose Reel",    icon: "flame",  status: "Operational" },
  { id: "EXT-4002", name: "Fire Extinguisher", icon: "wind",   status: "Operational" },
  { id: "FAP-5003", name: "Fire Alarm Panel",  icon: "bell",   status: "Minor"       },
];

const selectedAsset = {
  id: "SOR-1059",
  name: "Access Panel",
  status: "Critical",
  location: "Ground Floor, Main Entrance",
  installationDate: "12 Jan 2023",
  defects: [
    {
      name: "Access Panel Communication Failure",
      description: "The access panel is not communicating with the central system.",
      severity: "Critical",
      identifiedOn: "20 May 2024\n10:30 AM",
      status: "Open",
    },
  ],
  rectifications: [
    {
      action: "Replaced communication module and tested.",
      performedBy: "Rohit Sharma",
      date: "20 May 2024\n02:45 PM",
      status: "Completed",
      notes: "System communication restored successfully.",
    },
  ],
};

// ─── Helper Components ────────────────────────────────────────────────────────

const AssetIcon = ({ type, status }: { type: string; status: string }) => {
  const colorMap: Record<string, string> = {
    Critical:    "bg-red-100 text-red-600",
    Minor:       "bg-amber-100 text-amber-600",
    Operational: "bg-green-100 text-green-600",
  };
  const icons: Record<string, React.ReactNode> = {
    camera: <Camera className="h-4 w-4" />,
    zap:    <Zap    className="h-4 w-4" />,
    flame:  <Flame  className="h-4 w-4" />,
    wind:   <Wind   className="h-4 w-4" />,
    bell:   <Bell   className="h-4 w-4" />,
  };
  return (
    <div className={`h-9 w-9 rounded-full flex items-center justify-center flex-shrink-0 ${colorMap[status]}`}>
      {icons[type]}
    </div>
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  const variants: Record<string, string> = {
    Critical:      "bg-red-100 text-red-700 border-red-200",
    Minor:         "bg-amber-100 text-amber-700 border-amber-200",
    Operational:   "bg-green-100 text-green-700 border-green-200",
    Active:        "bg-green-100 text-green-700 border-green-200",
    Open:          "bg-red-100 text-red-700 border-red-200",
    Completed:     "bg-green-100 text-green-700 border-green-200",
    "In Progress": "bg-blue-100 text-blue-700 border-blue-200",
    Medium:        "bg-amber-100 text-amber-700 border-amber-200",
    Commercial:    "bg-gray-100 text-gray-700 border-gray-200",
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
  const [activeAsset, setActiveAsset] = useState(assets[0].id);
  const [listView, setListView] = useState(true);

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 p-6 font-sans">

      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Work Order Overview</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Review customer, building, asset and defect rectification details.
          </p>
        </div>
        <div className="flex gap-3">
          <Button className="bg-gray-900 hover:bg-gray-800 text-white gap-2">
            <Calendar className="h-4 w-4" />
            Plan Work Order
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
              <h2 className="text-base font-bold text-gray-900">{customerInfo.name}</h2>
              <StatusBadge status={customerInfo.status} />
              <StatusBadge status={customerInfo.type} />
            </div>

            {/* Ref · Co. · Website */}
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 flex-wrap">
              <span className="flex items-center gap-1">
                <Hash className="h-3 w-3" /> Ref: {customerInfo.ref}
              </span>
              <span className="text-gray-300">•</span>
              <span>{customerInfo.companyNumber}</span>
              <span className="text-gray-300">•</span>
              <button className="flex items-center gap-1 text-blue-600 hover:underline">
                <Globe className="h-3 w-3" /> {customerInfo.website}
              </button>
            </div>

            {/* Primary Contact */}
            <div className="border-t border-gray-100 pt-3 space-y-1.5">
              <p className="text-xs text-gray-400 mb-1.5">Primary Contact</p>
              <p className="text-sm font-semibold text-gray-800">{customerInfo.contact.primary}</p>
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Mail className="h-3 w-3 text-gray-400 flex-shrink-0" />
                {customerInfo.contact.email}
              </p>
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
                {customerInfo.contact.phone}
              </p>
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-gray-400 flex-shrink-0" />
                {customerInfo.contact.address}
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
                <h2 className="text-lg font-bold text-gray-900">{buildingInfo.name}</h2>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3 flex-shrink-0" />
                  {buildingInfo.address}
                </p>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-3 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-400">Reference</p>
                <p className="text-sm font-semibold text-gray-800 mt-0.5">{buildingInfo.reference}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Floors</p>
                <p className="text-sm font-semibold text-gray-800 mt-0.5 flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5 text-gray-400" />
                  {buildingInfo.floors}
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
                  <p className="text-sm font-bold text-gray-900">{workOrderSummary.woNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Date</p>
                  <p className="text-sm font-bold text-gray-900">{workOrderSummary.date}</p>
                </div>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-3 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-400">Status</p>
                <div className="mt-1">
                  <StatusBadge status={workOrderSummary.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-400">Priority</p>
                <div className="mt-1">
                  <StatusBadge status={workOrderSummary.priority} />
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
            <p className="text-xs text-gray-500">Select an asset to view its defects and rectification details.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
              <Input className="pl-8 h-9 text-sm w-52" placeholder="Search assets..." />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[340px_1fr] gap-4">

          {/* ── Asset List Panel ── */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100 overflow-y-auto max-h-[420px]">
                {assets.map((asset) => (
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
                      <p className="text-sm font-semibold text-gray-800">{asset.id}</p>
                      <p className="text-xs text-gray-500">{asset.name}</p>
                    </div>
                    <StatusBadge status={asset.status} />
                    <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ── Asset Detail Panel ── */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-6">

              {/* Asset Header */}
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                    <Camera className="h-6 w-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{selectedAsset.id}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm text-gray-500">{selectedAsset.name}</span>
                      <StatusBadge status={selectedAsset.status} />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-10">
                  <div>
                    <p className="text-xs text-gray-400">Location</p>
                    <p className="text-sm font-medium text-gray-800 mt-0.5">{selectedAsset.location}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Installation Date</p>
                    <p className="text-sm font-medium text-gray-800 mt-0.5">{selectedAsset.installationDate}</p>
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
                    Defects ({selectedAsset.defects.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="rectifications"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent bg-transparent px-4 pb-2.5 text-sm font-medium text-gray-500"
                  >
                    Rectifications ({selectedAsset.rectifications.length})
                  </TabsTrigger>
                </TabsList>

                {/* ── Defects Tab ── */}
                <TabsContent value="defects" className="mt-0">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-gray-800">Identified Defects</h4>
                    <span className="text-xs font-medium bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full border border-red-200">
                      1 Critical
                    </span>
                  </div>
                  <div className="rounded-lg border border-gray-200 overflow-hidden">
                    <div className="overflow-y-auto max-h-[280px]">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                          <tr>
                            {["Defect", "Description", "Severity", "Identified On", "Status"].map((h) => (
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
                          {selectedAsset.defects.map((d, i) => (
                            <tr key={i} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3.5 font-medium text-gray-800 max-w-[180px]">{d.name}</td>
                              <td className="px-4 py-3.5 text-gray-500 max-w-[220px]">{d.description}</td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={d.severity} />
                              </td>
                              <td className="px-4 py-3.5 text-gray-500 text-xs whitespace-pre-line">{d.identifiedOn}</td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={d.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </TabsContent>

                {/* ── Rectifications Tab ── */}
                <TabsContent value="rectifications" className="mt-0">
                  <div className="mb-3">
                    <h4 className="text-sm font-semibold text-gray-800">Rectifications</h4>
                  </div>
                  <div className="rounded-lg border border-gray-200 overflow-hidden">
                    <div className="overflow-y-auto max-h-[280px]">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                          <tr>
                            {["Rectification", "Performed By", "Date", "Status", "Notes"].map((h) => (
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
                          {selectedAsset.rectifications.map((r, i) => (
                            <tr key={i} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3.5 font-medium text-gray-800 max-w-[200px]">{r.action}</td>
                              <td className="px-4 py-3.5 text-gray-500">{r.performedBy}</td>
                              <td className="px-4 py-3.5 text-gray-500 text-xs whitespace-pre-line">{r.date}</td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={r.status} />
                              </td>
                              <td className="px-4 py-3.5 text-gray-500">{r.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </TabsContent>

              </Tabs>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
    </AppLayout>
    
  );
}