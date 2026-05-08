import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const Badge = ({ variant, children }) => {
  const styles = {
    minor: "bg-amber-100 text-amber-700 border border-amber-300",
    critical: "bg-red-100 text-red-600 border border-red-300",
    defect: "bg-red-100 text-red-500 text-[10px] font-semibold px-1.5 py-0.5 rounded",
    task: "bg-blue-100 text-blue-600 text-[10px] font-semibold px-1.5 py-0.5 rounded",
    todo: "bg-gray-100 text-gray-600 border border-gray-300 text-xs font-semibold px-2 py-0.5 rounded",
  };
  return (
    <span className={`inline-flex items-center rounded text-xs font-semibold px-2 py-0.5 uppercase tracking-wide ${styles[variant]}`}>
      {children}
    </span>
  );
};

const defects = [
  {
    id: "SOR-777",
    severity: "minor",
    date: "ID: 06-MAY",
    issue: '"Went Over Smoking"',
    action: "Inspect internal wiring and replace burnt air filters. Test system for 30 minutes post-repair.",
  },
  {
    id: "SOR-778",
    severity: "critical",
    date: "ID: 06-MAY",
    issue: '"Abnormal vibration during start-up"',
    action: "Tighten mounting bolts and check motor alignment. Replace dampening pads if worn.",
  },
];

const tasks = [
  {
    ref: "Action for SOR-778",
    sub: "TSK-1639",
    defect: "SOR-778",
    defectColor: "bg-blue-500",
    assignee: "Unassigned",
    dueBy: "TBD",
    status: "TO DO",
  },
  {
    ref: "Action for SOR-777",
    sub: "TSK-6544",
    defect: "SOR-777",
    defectColor: "bg-gray-400",
    assignee: "Unassigned",
    dueBy: "TBD",
    status: "TO DO",
  },
];

const assets = [
  { id: "AST-011", name: "HVAC Unit 04", defects: 2, tasks: 2 },
  { id: "AST-015", name: "Main Entrance Auto-Doors", defects: 1, tasks: 2 },
];

export default function WorkOrderPlan() {
  const navigate = useNavigate();
  const [activeAsset, setActiveAsset] = useState("AST-011");
  const [createdTasks, setCreatedTasks] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleCreateTask = (defectId) => {
    setCreatedTasks((prev) => ({ ...prev, [defectId]: true }));
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-[#f4f6fb] font-sans">

        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 px-3 sm:px-6 py-3 flex items-center justify-between shadow-sm sticky top-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0">
              <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.5]" />
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span className="text-sm sm:text-[18px] font-bold text-gray-800 tracking-wide whitespace-nowrap">
                  WORK ORDER PLAN
                </span>
                <span className="text-gray-300">/</span>
                <span className="text-sm sm:text-[18px] font-bold text-gray-800 tracking-wide truncate">
                  WO-VSZ5KAD0
                </span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 mt-0.5 flex-wrap">
                <span className="flex items-center gap-1 text-[10px] sm:text-xs text-gray-400">
                  <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Shubham Dhiman
                </span>
                <span className="flex items-center gap-1 text-[10px] sm:text-xs text-gray-400">
                  <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                  BLD-456
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 ml-2">
            {/* Desktop: Save Draft text button */}
            <button className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900 px-4 py-1.5 rounded-md border border-gray-200 hover:border-gray-300 transition-all">
              Save Draft
            </button>
            {/* Mobile: icon-only save */}
            <button className="sm:hidden p-1.5 rounded-md border border-gray-200 text-gray-500 hover:border-gray-300 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
            </button>
            <button className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 px-2.5 sm:px-4 py-1.5 rounded-md transition-all shadow-sm whitespace-nowrap">
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="hidden xs:inline sm:inline">Finalize Plan</span>
              <span className="xs:hidden sm:hidden">Finalize</span>
            </button>
          </div>
        </div>

        {/* Mobile: Assets toggle bar */}
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Assets with Defects</span>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            {activeAsset}
            <svg
              className={`w-3 h-3 transition-transform duration-200 ${sidebarOpen ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Mobile: Collapsible asset selector */}
        {sidebarOpen && (
          <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex flex-col gap-2 z-10 shadow-sm">
            {assets.map((asset) => (
              <button
                key={asset.id}
                onClick={() => { setActiveAsset(asset.id); setSidebarOpen(false); }}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  activeAsset === asset.id
                    ? "bg-blue-50 border-blue-400 ring-1 ring-blue-200"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-800">{asset.id}</div>
                      <div className="text-xs text-gray-400">{asset.name}</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-100 text-red-500">{asset.defects} DEFECTS</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-600">{asset.tasks} TASKS</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex gap-5 p-3 sm:p-5 lg:p-6">

          {/* Left Sidebar — desktop only */}
          <div className="hidden lg:block w-60 shrink-0">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Assets with Defects</span>
              <span className="bg-blue-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {assets.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  onClick={() => setActiveAsset(asset.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    activeAsset === asset.id
                      ? "bg-white border-blue-400 shadow-md ring-1 ring-blue-200"
                      : "bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-gray-800">{asset.id}</div>
                        <div className="text-xs text-gray-400 leading-tight">{asset.name}</div>
                      </div>
                    </div>
                    <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${asset.defects > 0 ? "bg-red-100 text-red-500" : "bg-gray-100 text-gray-400"}`}>
                      {asset.defects} DEFECTS
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-600">
                      {asset.tasks} TASKS
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex flex-col gap-3 sm:gap-4 min-w-0">

            {/* Rectification Requirements Header */}
            <div className="bg-white rounded-xl border border-gray-200 px-4 sm:px-5 py-3 sm:py-3.5 flex items-center gap-3 shadow-sm">
              <div className="w-8 h-8 sm:w-9 sm:h-9 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-bold text-gray-900">Rectification Requirements</div>
                <div className="text-xs text-gray-400">Asset: HVAC Unit 04 (AST-011)</div>
              </div>
            </div>

            {/* Defect Cards — 1 col mobile, 2 col md+ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {defects.map((defect) => (
                <div key={defect.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Badge variant={defect.severity}>{defect.severity}</Badge>
                    <span className="text-xs text-gray-400 font-medium">{defect.date}</span>
                  </div>
                  <div className="text-lg font-extrabold text-gray-900 tracking-tight">{defect.id}</div>
                  <div>
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Issue Reported:</div>
                    <div className="text-sm text-gray-600 italic">{defect.issue}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Recommended Action</div>
                    <div className="text-sm text-gray-600 leading-snug">{defect.action}</div>
                  </div>
                  <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-100">
                    <button className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:text-blue-500 hover:border-blue-300 transition-all">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                    {createdTasks[defect.id] ? (
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Task Created
                      </span>
                    ) : (
                      <button
                        onClick={() => handleCreateTask(defect.id)}
                        className="flex items-center gap-1.5 text-xs font-bold text-white bg-gray-900 hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-all"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Create Task
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Task Execution Schedule */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-blue-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <span className="text-sm font-bold text-gray-900">Task Execution Schedule</span>
                </div>
                <span className="text-[10px] sm:text-xs font-semibold text-gray-400 uppercase tracking-wide whitespace-nowrap">
                  2 Planned for this Asset
                </span>
              </div>

              {/* Desktop table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      {["Ref / Name", "Linked Defect", "Assignee", "Due By", "Status"].map((h) => (
                        <th key={h} className="text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest px-5 py-2.5 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((task, i) => (
                      <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="text-sm font-bold text-gray-800">{task.ref}</div>
                          <div className="text-xs text-gray-400">{task.sub}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${task.defectColor}`}></span>
                            {task.defect}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="flex items-center gap-1.5 text-sm text-gray-400">
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            {task.assignee}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="flex items-center gap-1.5 text-sm text-gray-400">
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {task.dueBy}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="todo">{task.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile task cards */}
              <div className="sm:hidden divide-y divide-gray-100">
                {tasks.map((task, i) => (
                  <div key={i} className="px-4 py-3.5 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-gray-800">{task.ref}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{task.sub}</div>
                      </div>
                      <Badge variant="todo">{task.status}</Badge>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${task.defectColor}`}></span>
                        {task.defect}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        {task.assignee}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Due: {task.dueBy}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

            </div>

          </div>
        </div>
      </div>
    </AppLayout>
  );
}