import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppLayout } from "@/components/layout/AppLayout";

const mockTasks = [
  {
    id: 1,
    priority: "Critical",
    name: "Access Panel Communication",
    description: "The access panel is not communicating with the central system.",
    asset: "SOR-1059",
    assetLabel: "Access Panel",
    location: "Ground Floor, Main Entrance",
    aiAction: "Check and restore communication module of access panel.",
    estTime: "45 mins",
    type: "Inspection",
    // icon: "🖥️",
  },
  {
    id: 2,
    priority: "Minor",
    name: "Sprinkler Head Leaking",
    description: "Water leakage detected from sprinkler head.",
    asset: "SPR-2044",
    assetLabel: "Sprinkler System",
    location: "2nd Floor, Corridor - A",
    aiAction: "Inspect and test sprinkler head for leakage.",
    estTime: "30 mins",
    type: "Inspection",
    // icon: "🔧",
  },
  {
    id: 3,
    priority: "Minor",
    name: "Fire Hose Reel Pressure Low",
    description: "Pressure is below the recommended limit.",
    asset: "FHR-3001",
    assetLabel: "Fire Hose Reel",
    location: "1st Floor, Lobby",
    aiAction: "Check water pressure and hose reel condition.",
    estTime: "30 mins",
    type: "Inspection",
    // icon: "🚒",
  },
  {
    id: 4,
    priority: "Critical",
    name: "Test Access Panel After Communication Restored",
    description: "Verify functionality after communication recovery.",
    asset: "SOR-1059",
    assetLabel: "Access Panel",
    location: "Ground Floor, Main Entrance",
    aiAction: "Test access panel after communication restored.",
    estTime: "15 mins",
    type: "Testing",
    // icon: "🖥️",
  },
  {
    id: 5,
    priority: "Low",
    name: "Generate Inspection Report & Update System",
    description: "Document the inspection and update system.",
    asset: "All Assets Multiple",
    assetLabel: "",
    location: "All Locations",
    aiAction: "Generate inspection report and update system.",
    estTime: "20 mins",
    type: "Documentation",
    icon: "📋",
  },

  {
    id: 1,
    priority: "Critical",
    name: "Access Panel Communication",
    description: "The access panel is not communicating with the central system.",
    asset: "SOR-1059",
    assetLabel: "Access Panel",
    location: "Ground Floor, Main Entrance",
    aiAction: "Check and restore communication module of access panel.",
    estTime: "45 mins",
    type: "Inspection",
    // icon: "🖥️",
  },
  {
    id: 2,
    priority: "Minor",
    name: "Sprinkler Head Leaking",
    description: "Water leakage detected from sprinkler head.",
    asset: "SPR-2044",
    assetLabel: "Sprinkler System",
    location: "2nd Floor, Corridor - A",
    aiAction: "Inspect and test sprinkler head for leakage.",
    estTime: "30 mins",
    type: "Inspection",
    // icon: "🔧",
  },
  {
    id: 3,
    priority: "Minor",
    name: "Fire Hose Reel Pressure Low",
    description: "Pressure is below the recommended limit.",
    asset: "FHR-3001",
    assetLabel: "Fire Hose Reel",
    location: "1st Floor, Lobby",
    aiAction: "Check water pressure and hose reel condition.",
    estTime: "30 mins",
    type: "Inspection",
    // icon: "🚒",
  },
  {
    id: 4,
    priority: "Critical",
    name: "Test Access Panel After Communication Restored",
    description: "Verify functionality after communication recovery.",
    asset: "SOR-1059",
    assetLabel: "Access Panel",
    location: "Ground Floor, Main Entrance",
    aiAction: "Test access panel after communication restored.",
    estTime: "15 mins",
    type: "Testing",
    // icon: "🖥️",
  },
  {
    id: 5,
    priority: "Low",
    name: "Generate Inspection Report & Update System",
    description: "Document the inspection and update system.",
    asset: "All Assets Multiple",
    assetLabel: "",
    location: "All Locations",
    aiAction: "Generate inspection report and update system.",
    estTime: "20 mins",
    type: "Documentation",
    icon: "📋",
  },
];

const floors = [
  {
    name: "Ground Floor",
    count: 2,
    children: [
      { name: "Access Panel", count: 1, items: [{ name: "SOR-1059", count: 1 }] },
      { name: "Fire Extinguisher", count: 0, items: [] },
    ],
  },
  {
    name: "1st Floor",
    count: 1,
    children: [
      { name: "Fire Hose Reel", count: 1, items: [{ name: "FHR-3001", count: 1 }] },
    ],
  },
  {
    name: "2nd Floor",
    count: 1,
    children: [
      { name: "Sprinkler System", count: 1, items: [{ name: "SPR-2044", count: 1 }] },
    ],
  },
  {
    name: "All Locations",
    count: 1,
    children: [
      { name: "Multiple Assets", count: 0, items: [] },
      { name: "All Assets", count: 1, items: [] },
    ],
  },
  {
    name: "Ground Floor",
    count: 2,
    children: [
      { name: "Access Panel", count: 1, items: [{ name: "SOR-1059", count: 1 }] },
      { name: "Fire Extinguisher", count: 0, items: [] },
    ],
  },
  {
    name: "1st Floor",
    count: 1,
    children: [
      { name: "Fire Hose Reel", count: 1, items: [{ name: "FHR-3001", count: 1 }] },
    ],
  },
  {
    name: "2nd Floor",
    count: 1,
    children: [
      { name: "Sprinkler System", count: 1, items: [{ name: "SPR-2044", count: 1 }] },
    ],
  },
  {
    name: "All Locations",
    count: 1,
    children: [
      { name: "Multiple Assets", count: 0, items: [] },
      { name: "All Assets", count: 1, items: [] },
    ],
  },
];

const priorityConfig = {
  Critical: { color: "bg-red-100 text-red-600 border-red-200", dot: "bg-red-500", icon: "●" },
  Minor: { color: "bg-amber-100 text-amber-600 border-amber-200", dot: "bg-amber-400", icon: "▲" },
  Low: { color: "bg-blue-100 text-blue-600 border-blue-200", dot: "bg-blue-400", icon: "ℹ" },
};

const typeConfig = {
  Inspection: "bg-violet-100 text-violet-700 border-violet-200",
  Testing: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Documentation: "bg-orange-100 text-orange-700 border-orange-200",
};

function PriorityBadge({ priority }) {
  const cfg = priorityConfig[priority] || priorityConfig.Low;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <span>{cfg.icon}</span>
      {priority}
    </span>
  );
}

function TypeBadge({ type }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${typeConfig[type] || "bg-gray-100 text-gray-600"}`}>
      {type}
    </span>
  );
}

function FloorTree({ floors }) {
  const [expanded, setExpanded] = useState({ "Ground Floor": true, "1st Floor": true, "2nd Floor": true, "All Locations": true });
  const [expandedChildren, setExpandedChildren] = useState({ "Access Panel": true, "Fire Hose Reel": true, "Sprinkler System": true, "Multiple Assets": true, "All Assets": true });

  return (
    <div className="text-sm space-y-1">
      {floors.map((floor) => (
        <div key={floor.name}>
          <button
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-gray-50 group"
            onClick={() => setExpanded((e) => ({ ...e, [floor.name]: !e[floor.name] }))}
          >
            <div className="flex items-center gap-2 text-gray-700 font-medium">
              <span className="text-gray-400 text-xs">{expanded[floor.name] ? "▼" : "▶"}</span>
              <span className="text-base">🏢</span>
              {floor.name}
            </div>
            {/* {floor.count > 0 && (
              <span className="text-xs bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {floor.count}
              </span>
            )} */}
          </button>
          {expanded[floor.name] && (
            <div className="ml-4 space-y-0.5">
              {floor.children.map((child) => (
                <div key={child.name}>
                  <button
                    className="w-full flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-50"
                    onClick={() => setExpandedChildren((e) => ({ ...e, [child.name]: !e[child.name] }))}
                  >
                    <div className="flex items-center gap-2 text-gray-600">
                      <span className="text-gray-400 text-xs">{expandedChildren[child.name] ? "▼" : "▶"}</span>
                      <span>🔧</span>
                      {child.name}
                    </div>
                    {/* {child.count > 0 && (
                      <span className="text-xs bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold">
                        {child.count}
                      </span>
                    )} */}
                  </button>
                  {expandedChildren[child.name] && child.items.length > 0 && (
                    <div className="ml-6 space-y-0.5">
                      {child.items.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-violet-50 border border-violet-100 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-violet-700 font-medium text-xs">
                            <span>📋</span>
                            {item.name}
                          </div>
                          {/* {item.count > 0 && (
                            <span className="text-xs bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold">
                              {item.count}
                            </span>
                          )} */}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function PlanWorkOrder() {
  const [taskSearch, setTaskSearch] = useState("");
  const [floorSearch, setFloorSearch] = useState("");

  const filtered = mockTasks.filter(
    (t) =>
      t.name.toLowerCase().includes(taskSearch.toLowerCase()) ||
      t.asset.toLowerCase().includes(taskSearch.toLowerCase())
  );

  return (
    <main style={{ marginTop: "13px" }}>
      <AppLayout styles={{ paddingLeft: 0}}>
        <div className="min-h-screen bg-gray-50 font-sans">
          {/* Page Header */}
          <div style={{ display: "flex", justifyContent: "space-between"}} className="bg-white border-b border-gray-100 px-6 py-4">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-violet-600 text-lg">
                📋
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Plan Work Order
                </h1>
                <p className="text-sm text-gray-500">
                  Review all defects organized by location and assets. Each
                  defect is converted into a task.
                </p>
              </div>
            </div>
            <Button className="bg-gray-900 hover:bg-gray-800 text-white gap-2">
              Assign & Schedule
            </Button>
          </div>

          {/* Meta Cards */}
          <div className="bg-white border-b border-gray-100 px-6 py-3">
            <div className="flex items-center gap-6 flex-wrap">
              {[
                { label: "Work Order", value: "WO-2024-1059", icon: "📋" },
                {
                  label: "Site",
                  value: "Pushpa Chandan Pvt Ltd",
                  sub: "Eent Ki Bhatti, Gurgaon",
                  icon: "🏢",
                },
                { label: "Date", value: "20 May 2024", icon: "📅" },
                {
                  label: "Total Assets",
                  value: "12",
                  valueClass: "text-violet-600",
                  icon: "🗂️",
                },
                {
                  label: "Total Tasks (Defects)",
                  value: "5",
                  valueClass: "text-red-500",
                  icon: "📝",
                },
                { label: "Estimated Time", value: "2 hr 20 mins", icon: "⏱️" },
              ].map((card) => (
                <div
                  key={card.label}
                  className="flex items-center gap-2 pr-6 border-r last:border-r-0 border-gray-100"
                >
                  <span className="text-lg">{card.icon}</span>
                  <div>
                    <div className="text-xs text-gray-400">{card.label}</div>
                    <div
                      className={`text-sm font-bold ${card.valueClass || "text-gray-800"}`}
                    >
                      {card.value}
                    </div>
                    {card.sub && (
                      <div className="text-xs text-gray-400">{card.sub}</div>
                    )}
                  </div>
                </div>
              ))}

              <div className="flex items-center gap-4 ml-auto">
                <div className="flex items-center gap-1.5">
                  <span className="text-red-500 text-lg font-bold">●</span>
                  <span className="text-xl font-bold text-gray-900">2</span>
                  <span className="text-xs text-gray-500">Critical</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-amber-400 text-lg">▲</span>
                  <span className="text-xl font-bold text-gray-900">2</span>
                  <span className="text-xs text-gray-500">Minor</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-blue-400 text-lg">ℹ</span>
                  <span className="text-xl font-bold text-gray-900">1</span>
                  <span className="text-xs text-gray-500">Low</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-violet-500 text-lg">≡</span>
                  <span className="text-xl font-bold text-gray-900">5</span>
                  <span className="text-xs text-gray-500">Total Tasks</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex h-[calc(100vh-220px)] overflow-hidden">
            {/* Left Sidebar */}
            <div className="w-72 bg-white border-r border-gray-200 flex flex-col shrink-0">
              <div className="p-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                    🔍
                  </span>
                  <Input
                    placeholder="Search floors, assets..."
                    className="pl-8 text-sm bg-gray-50 border-gray-200"
                    value={floorSearch}
                    onChange={(e) => setFloorSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-2 pb-4">
                <FloorTree floors={floors} />
              </div>
              <div className="border-t border-gray-100 px-4 py-3 flex justify-between text-sm bg-gray-50">
                <div>
                  <div className="text-xs text-gray-400">Total Assets</div>
                  <div className="font-bold text-gray-800">12</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400">Assets with Tasks</div>
                  <div className="font-bold text-gray-800">5</div>
                </div>
              </div>
            </div>

            {/* Right Panel */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Panel Header */}
              <div className="bg-white border-b border-gray-100 px-5 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-violet-500 text-xl">✦</span>
                  <div>
                    <div className="text-sm font-bold text-gray-900">
                      Tasks Generated from Defects (5)
                    </div>
                    <div className="text-xs text-gray-400">
                      Each defect is converted into an actionable task by AI.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                      🔍
                    </span>
                    <Input
                      placeholder="Search tasks..."
                      className="pl-8 w-52 text-sm bg-gray-50 border-gray-200"
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-gray-600 border-gray-200"
                  >
                    <span>⚙️</span> Filter
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-violet-600 border-violet-200 bg-violet-50 hover:bg-violet-100"
                  >
                    <span>✦</span> Re-analyze Defects
                  </Button>
                </div>
              </div>

              {/* Table */}
              <div className="flex-1 overflow-auto" style={{ maxHeight: "80vh"}}>
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-50 border-b border-gray-200 z-10">
                    <tr>
                      {[
                        "Task (Defect)",
                        "Location",
                        "AI Recommended Action",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map((task) => (
                      <tr
                        key={task.id}
                        className="bg-white hover:bg-violet-50/40 transition-colors cursor-pointer group"
                      >
                        <td className="px-4 py-3 min-w-[220px]">
                          <div className="flex items-start gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-base shrink-0">
                              {task.icon}
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900 leading-snug">
                                {task.name}
                              </div>
                              <div className="text-xs text-gray-400 mt-0.5 max-w-[200px] leading-snug">
                                {task.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                          {task.location}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 max-w-[200px] leading-snug">
                          {task.aiAction}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    </main>
  );
}