import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Globe,
  Hash,
  Mail,
  MapPin,
  Phone,
  Users,
  RotateCcw,
} from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { getBuilding } from "@/services/buildings";
import { getCustomer } from "@/services/customers";
import { listTeamMembers } from "@/services/teams";
import { getWorkOrder, listWorkOrderDefects, updateWorkOrder, type WorkOrderDefect } from "@/services/workOrders";
import { WorkOrderSitePacksTab } from "@/components/work-orders/WorkOrderSitePacksTab";
import SignatureCanvas from "react-signature-canvas";
import { toast } from "sonner";


function safeDateLabel(value: any) {
  if (!value) return "N/A";
  try {
    return format(new Date(value), "dd MMM yyyy");
  } catch {
    return String(value);
  }
}

function safeDateTimeLabel(value: any) {
  if (!value) return null;
  try {
    return format(new Date(value), "dd MMM yyyy, hh:mm a");
  } catch {
    return String(value);
  }
}

function initials(value: any) {
  const s = String(value || "").trim();
  if (!s) return "NA";
  const parts = s.split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] || "N";
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] : parts[0]?.[1];
  return `${a}${b || ""}`.toUpperCase();
}

export default function WorkOrderDetails() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const workOrderId = String(id || "").trim();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"job" | "site_packs" | "completion">("job");
  const [completionFirstName, setCompletionFirstName] = useState("");
  const [completionCheckIn, setCompletionCheckIn] = useState("");
  const [completionConfirmed, setCompletionConfirmed] = useState(false);
  const [hasCompletionSignature, setHasCompletionSignature] = useState(false);
  const completionSigCanvas = useRef<SignatureCanvas | null>(null);

  const { data: wo, isLoading: woLoading } = useQuery({
    queryKey: ["work-order-details", workOrderId],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const customerId = String((wo as any)?.customer || "").trim();
  const buildingId = String((wo as any)?.building || "").trim();
  const teamId = String((wo as any)?.team || "").trim();

  const { data: customer } = useQuery({
    queryKey: ["work-order-details", workOrderId, "customer", customerId],
    queryFn: async () => getCustomer(customerId),
    enabled: !!customerId,
    retry: 1,
  });

  const { data: building } = useQuery({
    queryKey: ["work-order-details", workOrderId, "building", buildingId],
    queryFn: async () => getBuilding(buildingId),
    enabled: !!buildingId,
    retry: 1,
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "team-members", teamId],
    queryFn: async () => {
      const res = await listTeamMembers(teamId);
      return Array.isArray(res) ? res : [];
    },
    enabled: !!teamId,
    retry: 1,
  });

  const { data: defects = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "defects"],
    queryFn: async () => {
      const res = await listWorkOrderDefects(workOrderId);
      return Array.isArray(res) ? res : [];
    },
    enabled: !!workOrderId,
    retry: 1,
  });

  const defectStats = useMemo(() => {
    const all = defects as WorkOrderDefect[];
    const total = all.length;
    const completed = all.filter((d: any) => String(d.status) === "completed").length;
    return { total, completed };
  }, [defects]);

  const workOrderStatus = String((wo as any)?.status || "").trim();
  const canShowCompletionTab = workOrderStatus === "in_progress" || workOrderStatus === "completed" || workOrderStatus === "verified";
  const canStartJob = workOrderStatus === "created";

  const startJobMutation = useMutation({
    mutationFn: async () => {
      if (!workOrderId) throw new Error("Missing work order id");
      if (!canStartJob) throw new Error("Job cannot be started");
      const startDate = new Date().toISOString().slice(0, 10);
      return await updateWorkOrder(workOrderId, { status: "in_progress", start_date: startDate } as any);
    },
    onSuccess: async () => {
      toast.success("Job started");
      await queryClient.invalidateQueries({ queryKey: ["work-order-details", workOrderId] });
      await queryClient.invalidateQueries({ queryKey: ["work-order-detail", workOrderId] });
      await queryClient.invalidateQueries({ queryKey: ["work-orders"] });
      setActiveTab("completion");
    },
    onError: (err: any) => toast.error(err?.message || "Failed to start job"),
  });

  const completionNotes = useMemo(() => {
    const lines = [
      `Supervisor first name: ${completionFirstName || "—"}`,
      `Check-in: ${completionCheckIn || "—"}`,
      `Confirmed: ${completionConfirmed ? "Yes" : "No"}`,
      `Signature captured: ${hasCompletionSignature ? "Yes" : "No"}`,
    ];
    return lines.join("\n");
  }, [completionFirstName, completionCheckIn, completionConfirmed, hasCompletionSignature]);

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (String((wo as any)?.status) === "completed") throw new Error("Work order is already completed");
      if (!completionFirstName.trim()) throw new Error("First Name is required");
      if (!completionCheckIn) throw new Error("Check-In is required");
      if (!completionConfirmed) throw new Error("Please confirm the statement");
      if (!hasCompletionSignature) throw new Error("Supervisor Signature is required");
      if (defectStats.total > 0 && defectStats.completed < defectStats.total) {
        throw new Error("Complete all defects before submitting");
      }

      return await updateWorkOrder(workOrderId, {
        status: "completed",
        completed_at: new Date().toISOString(),
        completion_notes: completionNotes || null,
      } as any);
    },
    onSuccess: async () => {
      toast.success("Work order marked completed");
      await queryClient.invalidateQueries({ queryKey: ["work-order-details", workOrderId] });
      await queryClient.invalidateQueries({ queryKey: ["work-order-detail", workOrderId] });
      await queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
    onError: (err: any) => toast.error(err?.message || "Failed to complete"),
  });

  const teamMemberUserIds = useMemo(() => {
    return (teamMembers as any[]).map((m: any) => m?.user).filter(Boolean);
  }, [teamMembers]);

  const workflowSteps = useMemo(() => {
    const createdAt = safeDateTimeLabel((wo as any)?.created_at);
    const assignedAt = safeDateTimeLabel((wo as any)?.updated_at);
    const completedAt = safeDateTimeLabel((wo as any)?.completed_at);

    return [
      { key: "created", title: "Work Order Created", subtitle: createdAt || "N/A", done: true },
      {
        key: "assigned",
        title: "Team Assigned",
        subtitle: assignedAt || "N/A",
        done: Boolean((wo as any)?.team || (wo as any)?.assigned_to),
      },
      { key: "completed", title: "Work Completed", subtitle: completedAt || "Pending", done: Boolean((wo as any)?.completed_at) },
    ];
  }, [wo]);

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 p-6 font-sans">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <Button type="button" variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back" className="mt-0.5">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-[22px] font-bold text-gray-900 leading-tight">Work Order Details</h1>
              <p className="text-sm text-gray-500">Detailed view of the current work order status and requirements.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {workOrderStatus === "in_progress" && (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 uppercase text-[10px] font-black tracking-widest border border-emerald-200">
                Job in progress
              </Badge>
            )}
            {canStartJob && (
              <Button
                type="button"
                className="bg-gray-900 hover:bg-gray-800"
                onClick={() => startJobMutation.mutate()}
                disabled={startJobMutation.isPending}
              >
                START JOB
              </Button>
            )}
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-full"
        >
          <TabsList className="border-b border-gray-200 bg-transparent p-0 mb-6 h-auto w-full justify-start rounded-none">
            <TabsTrigger
              value="job"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-gray-900 data-[state=active]:text-gray-900 data-[state=active]:shadow-none data-[state=active]:bg-transparent bg-transparent px-4 pb-2.5 text-sm font-black text-gray-500"
            >
              Job Details
            </TabsTrigger>
            <TabsTrigger
              value="site_packs"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-gray-900 data-[state=active]:text-gray-900 data-[state=active]:shadow-none data-[state=active]:bg-transparent bg-transparent px-4 pb-2.5 text-sm font-black text-gray-500"
            >
              Site Packs
            </TabsTrigger>
            {canShowCompletionTab && (
              <TabsTrigger
                value="completion"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-gray-900 data-[state=active]:text-gray-900 data-[state=active]:shadow-none data-[state=active]:bg-transparent bg-transparent px-4 pb-2.5 text-sm font-black text-gray-500"
              >
                Completion Form
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="job" className="mt-0">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-6">
                <Card className="border border-gray-200 shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">Customer Information</div>
                        <div className="mt-2 text-base font-black text-gray-900 truncate">{(customer as any)?.name || (wo as any)?.customer_name || "Customer"}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          <span className="inline-flex items-center gap-1">
                            <Hash className="h-3.5 w-3.5" />
                            Ref: {(customer as any)?.account_reference || "N/A"}
                          </span>
                          {(customer as any)?.service_tier && (
                            <span className="inline-flex items-center gap-1">
                              <ExternalLink className="h-3.5 w-3.5" />
                              {String((customer as any)?.service_tier)}
                            </span>
                          )}
                          {(customer as any)?.industry_sector && (
                            <span className="inline-flex items-center gap-1">
                              <Globe className="h-3.5 w-3.5" />
                              {String((customer as any)?.industry_sector)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(customer as any)?.contract_status && (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 uppercase text-[10px] font-black tracking-widest border border-emerald-200">
                            {String((customer as any)?.contract_status).replace(/_/g, " ")}
                          </Badge>
                        )}
                        {(customer as any)?.service_tier && (
                          <Badge variant="secondary" className="uppercase text-[10px] font-black tracking-widest">
                            {String((customer as any)?.service_tier).replace(/_/g, " ")}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <Separator className="my-4" />

                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Primary Contact</div>
                    <div className="mt-2 space-y-1 text-sm">
                      <div className="font-bold text-gray-900">{(customer as any)?.primary_contact_name || "N/A"}</div>
                      <div className="text-xs text-gray-500">
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5" />
                          <span className="truncate">{(customer as any)?.primary_contact_email || "N/A"}</span>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5" />
                          <span className="truncate">{(customer as any)?.primary_contact_phone || "N/A"}</span>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">
                        <div className="flex items-start gap-2">
                          <MapPin className="h-3.5 w-3.5 mt-0.5" />
                          <span className="line-clamp-2">
                            {[(customer as any)?.address, (customer as any)?.city, (customer as any)?.postcode].filter(Boolean).join(", ") || "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-gray-200 shadow-sm">
                  <CardContent className="p-5">
                    <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">Building Information</div>
                    <div className="mt-3 flex items-start gap-3">
                      <div className="h-10 w-10 rounded-xl border border-gray-200 bg-white grid place-items-center text-gray-700">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-black text-gray-900 truncate">{(building as any)?.name || (wo as any)?.building_name || "Building"}</div>
                        <div className="mt-1 text-xs text-gray-500 line-clamp-2">
                          {[(building as any)?.address, (building as any)?.city, (building as any)?.postcode].filter(Boolean).join(", ") || "N/A"}
                        </div>
                      </div>
                    </div>

                    <Separator className="my-4" />

                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Reference</div>
                        <div className="mt-1 font-black text-gray-900">{(building as any)?.reference_code || "N/A"}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Floors</div>
                        <div className="mt-1 font-black text-gray-900">
                          {Number((building as any)?.total_floors ?? (building as any)?.floor_count ?? 0) || "N/A"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-gray-200 shadow-sm">
                  <CardContent className="p-5">
                    <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">Work Order Summary</div>

                    <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">WO Number</div>
                          <div className="mt-1 text-base font-black text-gray-900">
                            {woLoading ? "Loadingâ€¦" : (wo as any)?.work_order_number || `WO-${workOrderId}`}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</div>
                          <div className="mt-1 text-sm font-black text-gray-900">{safeDateLabel((wo as any)?.created_at)}</div>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</div>
                          <div className="mt-1">
                            <Badge variant="secondary" className="uppercase text-[10px] font-black tracking-widest">
                              {String((wo as any)?.status || "created").replace(/_/g, " ")}
                            </Badge>
                          </div>
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Priority</div>
                          <div className="mt-1">
                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 uppercase text-[10px] font-black tracking-widest border border-amber-200">
                              {String((wo as any)?.priority || "medium").replace(/_/g, " ")}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-8 space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
              <Card className="border border-gray-200 shadow-sm overflow-hidden h-full">
                <CardContent className="p-0 h-full">
                  <div
                    className="text-white p-6 rounded-xl h-full flex flex-col"
                    style={{ background: "linear-gradient(135deg, #020617 0%, #0f172a 55%, #1e293b 100%)" }}
                  >
                    <div className="text-[11px] font-black tracking-widest uppercase text-slate-300">Workflow Progress</div>

                    <div className="mt-5 space-y-5 flex-1">
                      {workflowSteps.map((step, idx) => (
                        <div key={step.key} className="flex items-start gap-4">
                          <div className="relative">
                            <div className={cn("h-3.5 w-3.5 rounded-full mt-1", step.done ? "bg-emerald-400" : "bg-slate-600")} />
                            {idx !== workflowSteps.length - 1 && <div className="absolute left-[6px] top-5 h-[34px] w-px bg-slate-700" />}
                          </div>
                          <div className="min-w-0">
                            <div className={cn("text-sm font-black", step.done ? "text-white" : "text-slate-400")}>{step.title}</div>
                            <div className={cn("text-xs mt-0.5", step.done ? "text-slate-200" : "text-slate-500")}>{step.subtitle}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6">
                      {/* intentionally removed: View Full History */}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-gray-200 shadow-sm h-full">
                <CardContent className="p-5 h-full flex flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">Assigned Team</div>
                    {workOrderId && (
                      <Button
                        variant="link"
                        className="p-0 h-auto text-xs font-black text-blue-600"
                        onClick={() => navigate(`/work-orders/${workOrderId}/assign-team`)}
                      >
                        Change
                      </Button>
                    )}
                  </div>

                  <div className="mt-4 flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-white border border-gray-200 grid place-items-center text-gray-900 shrink-0">
                      <Users className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-sm font-black text-gray-900 inline-flex items-center gap-2">
                        <span className="min-w-0 truncate">{(wo as any)?.team_name || "Unassigned"}</span>
                        {teamMembers.length ? <span className="text-gray-500 font-bold shrink-0">({teamMembers.length} members)</span> : null}
                      </div>
                      <div className="mt-1 text-[10px] font-black tracking-widest uppercase text-blue-600">{teamId ? "Active Team" : "No team assigned"}</div>
                    </div>
                  </div>

                  {teamMembers.length > 0 && (
                    <div className="mt-5 space-y-3">
                      {(teamMembers as any[]).slice(0, 6).map((m: any) => (
                        <div
                          key={m.id}
                          className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-full border border-gray-200 bg-white grid place-items-center text-xs font-black text-gray-700 shrink-0">
                              {initials(m.user_name || m.user_email)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-black text-gray-900 truncate">{m.user_name || m.user_email || "Member"}</div>
                              <div className="text-[10px] text-gray-500 uppercase tracking-widest font-black">
                                {String(m.role || "member").replace(/_/g, " ")}
                              </div>
                            </div>
                          </div>
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 uppercase text-[10px] font-black tracking-widest border border-emerald-200 shrink-0">
                            Available
                          </Badge>
                        </div>
                      ))}
                      {teamMembers.length > 6 && <div className="text-xs text-gray-500">Showing 6 of {teamMembers.length} members.</div>}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">Defects</div>
                    <p className="mt-1 text-xs text-gray-500">
                      {defectStats.completed} of {defectStats.total} completed
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {defects.length === 0 ? (
                    <div className="rounded-md border border-dashed border-gray-200 p-8 text-sm text-gray-500 text-center">No defects found for this work order.</div>
                  ) : (
                    (defects as any[]).slice(0, 10).map((d) => (
                      <div key={d.id} className="rounded-xl border border-gray-200 bg-white px-4 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-black text-gray-900 truncate">{d.component || "Defect"}</div>
                            <div className="text-xs text-gray-500 line-clamp-2">{d.description}</div>
                          </div>
                          <Badge variant="secondary" className="uppercase text-[10px] font-black tracking-widest shrink-0">
                            {String(d.status || "identified").replace(/_/g, " ")}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                  {defects.length > 10 && <div className="text-xs text-gray-500">Showing 10 of {defects.length} defects.</div>}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="site_packs" className="mt-0">
        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="p-5">
            <div>
              <WorkOrderSitePacksTab workOrderId={workOrderId} buildingId={buildingId} />
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {canShowCompletionTab && (
      <TabsContent value="completion" className="mt-0">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-900">Completion Form</h2>
                  </div>
                </div>

                <div className="mt-8 space-y-8">
                  {defectStats.total > 0 && defectStats.completed < defectStats.total && (
                    <div className="flex items-center gap-2 text-xs text-gray-900 bg-gray-100 rounded-md px-3 py-2">
                      <span className="font-black">Note:</span> Complete all defects before submitting the completion form.
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-900">
                      First Name<span className="text-red-500">*</span>
                    </Label>
                    <Input
                      placeholder="eg.John"
                      value={completionFirstName}
                      onChange={(e) => setCompletionFirstName(e.target.value)}
                      className="h-12"
                      disabled={completeMutation.isPending}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-900">Check- In</Label>
                    <Input
                      type="datetime-local"
                      value={completionCheckIn}
                      onChange={(e) => setCompletionCheckIn(e.target.value)}
                      className="h-12"
                      disabled={completeMutation.isPending}
                    />
                  </div>

                  <div className="flex items-start gap-3 pt-2">
                    <Checkbox
                      checked={completionConfirmed}
                      onCheckedChange={(v) => setCompletionConfirmed(Boolean(v))}
                      className="mt-1"
                      disabled={completeMutation.isPending}
                    />
                    <div className="text-sm text-gray-900 font-semibold leading-relaxed">
                      I'm being the responsible person to confirm that the work done in this job is accurate and up to marks.
                      <span className="text-red-500"> *</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <Label className="text-sm font-semibold text-gray-900">
                        Supervisor Signature<span className="text-red-500">*</span>
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          completionSigCanvas.current?.clear();
                          setHasCompletionSignature(false);
                        }}
                        aria-label="Clear signature"
                        className="h-9 w-9"
                        disabled={completeMutation.isPending}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="rounded-md border border-gray-200 overflow-hidden bg-white">
                      <SignatureCanvas
                        ref={completionSigCanvas as any}
                        penColor="#111827"
                        canvasProps={{ className: "w-full h-[180px]" }}
                        onEnd={() => setHasCompletionSignature(true)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      className="px-10 bg-gray-900 hover:bg-gray-800"
                      onClick={() => completeMutation.mutate()}
                      disabled={completeMutation.isPending || String((wo as any)?.status) === "completed"}
                    >
                      SUBMIT
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-5">
                <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">Summary</div>
                <div className="mt-3 text-xs text-gray-600">
                  {defectStats.completed} of {defectStats.total} defects completed
                </div>
                <div className="mt-4">
                  <Button type="button" variant="outline" className="w-full" onClick={() => navigate(`/work-orders/${workOrderId}/details`)}>
                    Back to Job Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </TabsContent>
      )}
    </Tabs>
  </div>
    </AppLayout>
  );
}
