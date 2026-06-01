import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Building2,
  ExternalLink,
  Globe,
  Hash,
  Mail,
  MapPin,
  Phone,
  Users,
  ArrowRight,
  FileText,
  Loader2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getBuilding } from "@/services/buildings";
import { getCustomer } from "@/services/customers";
import { listTeamMembers } from "@/services/teams";
import { getWorkOrder, getWorkOrderPdf } from "@/services/workOrders";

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

export function FRAWorkOrderTab({ workOrderId }: { workOrderId: string }) {
  const [downloading, setDownloading] = useState(false);

  const { data: wo, isLoading: woLoading } = useQuery({
    queryKey: ["work-order-details", workOrderId],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
    refetchInterval: 5000,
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

  const workflowSteps = useMemo(() => {
    const createdAt = safeDateTimeLabel((wo as any)?.created_at);
    const assignedAt = safeDateTimeLabel((wo as any)?.updated_at);
    const completedAt = safeDateTimeLabel((wo as any)?.completed_at);
    return [
      {
        key: "created",
        title: "Work Order Created",
        subtitle: createdAt || "N/A",
        done: true,
      },
      {
        key: "assigned",
        title: "Team Assigned",
        subtitle: assignedAt || "N/A",
        done: Boolean((wo as any)?.team || (wo as any)?.assigned_to),
      },
      {
        key: "completed",
        title: "Work Completed",
        subtitle: completedAt || "Pending",
        done: Boolean((wo as any)?.completed_at),
      },
    ];
  }, [wo]);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const result = await getWorkOrderPdf(workOrderId);
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        result.filename || `WorkOrder_${(wo as any)?.work_order_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloading(false);
    }
  };

  if (woLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!wo)
    return (
      <div className="text-center py-12 text-muted-foreground">
        Work order not found.
      </div>
    );

  return (
    <div className="space-y-5 font-sans">
      {/* ── Header bar ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-base font-semibold">
            {(wo as any)?.work_order_number || "Work Order"}
          </h2>
          <Badge variant="outline" className="text-[10px] capitalize">
            {String((wo as any)?.status || "created").replace(/_/g, " ")}
          </Badge>
        </div>
        <Button size="sm" onClick={handleDownloadPDF} disabled={downloading}>
          {downloading ? (
            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
          ) : (
            <FileText className="h-4 w-4 mr-1.5" />
          )}
          Download PDF
        </Button>
      </div>

      {/* ── Job Details ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Customer */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">
                    Customer Information
                  </div>
                  <div className="mt-2 text-base font-black text-gray-900 truncate">
                    {(customer as any)?.name ||
                      (wo as any)?.customer_name ||
                      "Customer"}
                  </div>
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
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {(customer as any)?.contract_status && (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 uppercase text-[10px] font-black tracking-widest border border-emerald-200">
                      {String((customer as any)?.contract_status).replace(
                        /_/g,
                        " ",
                      )}
                    </Badge>
                  )}
                  {(customer as any)?.service_tier && (
                    <Badge
                      variant="secondary"
                      className="uppercase text-[10px] font-black tracking-widest"
                    >
                      {String((customer as any)?.service_tier).replace(
                        /_/g,
                        " ",
                      )}
                    </Badge>
                  )}
                </div>
              </div>
              <Separator className="my-4" />
              <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Primary Contact
              </div>
              <div className="mt-2 space-y-1 text-sm">
                <div className="font-bold text-gray-900">
                  {(customer as any)?.primary_contact_name || "N/A"}
                </div>
                <div className="text-xs text-gray-500 flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5" />
                  <span className="truncate">
                    {(customer as any)?.primary_contact_email || "N/A"}
                  </span>
                </div>
                <div className="text-xs text-gray-500 flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5" />
                  <span className="truncate">
                    {(customer as any)?.primary_contact_phone || "N/A"}
                  </span>
                </div>
                <div className="text-xs text-gray-500 flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 mt-0.5" />
                  <span className="line-clamp-2">
                    {[
                      (customer as any)?.address,
                      (customer as any)?.city,
                      (customer as any)?.postcode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "N/A"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Building */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-5">
              <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">
                Building Information
              </div>
              <div className="mt-3 flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl border border-gray-200 bg-white grid place-items-center text-gray-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-black text-gray-900 truncate">
                    {(building as any)?.name ||
                      (wo as any)?.building_name ||
                      "Building"}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 line-clamp-2">
                    {[
                      (building as any)?.address,
                      (building as any)?.city,
                      (building as any)?.postcode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "N/A"}
                  </div>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    Reference
                  </div>
                  <div className="mt-1 font-black text-gray-900">
                    {(building as any)?.reference_code || "N/A"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    Floors
                  </div>
                  <div className="mt-1 font-black text-gray-900">
                    {Number(
                      (building as any)?.total_floors ??
                        (building as any)?.floor_count ??
                        0,
                    ) || "N/A"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* WO Summary */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-5">
              <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">
                Work Order Summary
              </div>
              <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      WO Number
                    </div>
                    <div className="mt-1 text-base font-black text-gray-900">
                      {(wo as any)?.work_order_number || `WO-${workOrderId}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      Date
                    </div>
                    <div className="mt-1 text-sm font-black text-gray-900">
                      {safeDateLabel((wo as any)?.created_at)}
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      Status
                    </div>
                    <div className="mt-1">
                      <Badge
                        variant="secondary"
                        className="uppercase text-[10px] font-black tracking-widest"
                      >
                        {String((wo as any)?.status || "created").replace(
                          /_/g,
                          " ",
                        )}
                      </Badge>
                    </div>
                  </div>
                  <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      Priority
                    </div>
                    <div className="mt-1">
                      <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 uppercase text-[10px] font-black tracking-widest border border-amber-200">
                        {String((wo as any)?.priority || "medium").replace(
                          /_/g,
                          " ",
                        )}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 items-stretch">
            {/* Workflow Progress */}
            <Card className="border border-gray-200 shadow-sm overflow-hidden h-full">
              <CardContent className="p-6 h-full flex flex-col">
                <div className="text-[11px] font-black tracking-widest uppercase text-gray-400">
                  Workflow Progress
                </div>
                <div className="mt-5 space-y-5 flex-1">
                  {workflowSteps.map((step, idx) => (
                    <div key={step.key} className="flex items-start gap-4">
                      <div className="relative">
                        <div
                          className={cn(
                            "h-3.5 w-3.5 rounded-full mt-1",
                            step.done ? "bg-emerald-500" : "bg-gray-300",
                          )}
                        />
                        {idx !== workflowSteps.length - 1 && (
                          <div className="absolute left-[6px] top-5 h-[34px] w-px bg-gray-200" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div
                          className={cn(
                            "text-sm font-black",
                            step.done ? "text-gray-900" : "text-gray-500",
                          )}
                        >
                          {step.title}
                        </div>
                        <div
                          className={cn(
                            "text-xs mt-0.5",
                            step.done ? "text-gray-600" : "text-gray-400",
                          )}
                        >
                          {step.subtitle}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Assigned Team */}
            <Card className="border border-gray-200 shadow-sm h-full">
              <CardContent className="p-5 h-full flex flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="text-[11px] font-black tracking-tight uppercase text-gray-400">
                    Assigned Team
                  </div>
                  <ArrowRight className="h-4 w-4 text-gray-400" />
                </div>
                <div className="mt-4 flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-white border border-gray-200 grid place-items-center text-gray-900 shrink-0">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="text-sm font-black text-gray-900 inline-flex items-center gap-2">
                      <span className="min-w-0 truncate">
                        {(wo as any)?.team_name || "Unassigned"}
                      </span>
                      {(teamMembers as any[]).length ? (
                        <span className="text-gray-500 font-bold shrink-0">
                          ({(teamMembers as any[]).length} members)
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-[10px] font-black tracking-widest uppercase text-blue-600">
                      {teamId ? "Active Team" : "No team assigned"}
                    </div>
                  </div>
                </div>
                {(teamMembers as any[]).length > 0 && (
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
                            <div className="text-sm font-black text-gray-900 truncate">
                              {m.user_name || m.user_email || "Member"}
                            </div>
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
                    {(teamMembers as any[]).length > 6 && (
                      <div className="text-xs text-gray-500">
                        Showing 6 of {(teamMembers as any[]).length} members.
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
