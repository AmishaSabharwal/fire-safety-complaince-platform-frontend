import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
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
  FileText,
  Users,
} from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getBuilding } from "@/services/buildings";
import { getCustomer } from "@/services/customers";
import { listTeamMembers } from "@/services/teams";
import { getWorkOrder, getWorkOrderPdf, listWorkOrderDefects, type WorkOrderDefect } from "@/services/workOrders";

function escapeHtml(value: any) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function compactStatus(value: any) {
  return String(value || "").replace(/_/g, " ").trim() || "N/A";
}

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

  const viewPdf = async () => {
    const win = window.open("", "_blank");
    try {
      const res = await getWorkOrderPdf(workOrderId);
      const blobUrl = URL.createObjectURL(res.blob);
      if (win) win.location.href = blobUrl;
      else window.location.href = blobUrl;
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (e: any) {
      if (win) win.close();
      // eslint-disable-next-line no-console
      console.error(e);
      alert(e?.message || "Failed to open PDF");
    }
  };

  const printPdf = () => {
    const workOrderNumber = (wo as any)?.work_order_number || `WO-${workOrderId || "N/A"}`;
    const customerName = (customer as any)?.name || (wo as any)?.customer_name || "N/A";
    const buildingName = (building as any)?.name || (wo as any)?.building_name || "N/A";
    const buildingAddr = [(building as any)?.address, (building as any)?.city, (building as any)?.postcode].filter(Boolean).join(", ") || "N/A";
    const customerAddr = [(customer as any)?.address, (customer as any)?.city, (customer as any)?.postcode].filter(Boolean).join(", ") || "N/A";

    // Inline shield mark (matches the "Compliance Platform" brand lockup).
    const logoSvg = `
      <svg width="30" height="30" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-label="Fire Safety logo">
        <path
          d="M12 2.25l7 3.5v6.1c0 5.02-3.23 9.56-7 10.9-3.77-1.34-7-5.88-7-10.9v-6.1l7-3.5z"
          fill="none"
          stroke="#0f172a"
          stroke-width="1.9"
          stroke-linejoin="round"
        />
      </svg>
    `;

    const defectsRows =
      (defects as any[]).length === 0
        ? `<tr><td colspan="4" class="muted">No defects found for this work order.</td></tr>`
        : (defects as any[])
            .slice(0, 25)
            .map(
              (d) => `
                <tr>
                  <td>${escapeHtml(d?.description || "N/A")}</td>
                  <td>${escapeHtml(d?.component || "N/A")}</td>
                  <td>${escapeHtml(d?.severity || "N/A")}</td>
                  <td>${escapeHtml(compactStatus(d?.status || "identified"))}</td>
                </tr>
              `
            )
            .join("");

    const membersRows =
      (teamMembers as any[]).length === 0
        ? `<div class="muted">No members found.</div>`
        : (teamMembers as any[])
            .slice(0, 18)
            .map((m) => {
              const name = m?.user_name || m?.user_email || "Member";
              const role = compactStatus(m?.role || "member").toUpperCase();
              const ini = initials(name);
              return `
                <div class="member">
                  <div class="avatar">${escapeHtml(ini)}</div>
                  <div class="member-body">
                    <div class="member-name">${escapeHtml(name)}</div>
                    <div class="member-role">${escapeHtml(role)}</div>
                  </div>
                </div>
              `;
            })
            .join("");

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(workOrderNumber)} - Work Order Summary</title>
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; background: #ffffff; }
      .wrap { max-width: 980px; margin: 0 auto; padding: 0; }
      .header { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
      .brand { display: flex; align-items: center; gap: 10px; }
      .logo { height: 36px; width: 36px; border-radius: 10px; border: 1px solid #e2e8f0; display: grid; place-items: center; background: #ffffff; }
      .title { font-size: 16px; font-weight: 900; line-height: 1.1; }
      .subtitle { font-size: 11px; color: #64748b; margin-top: 2px; }
      .wo { font-size: 20px; font-weight: 900; margin-top: 14px; }
      .meta { font-size: 11px; color: #475569; margin-top: 4px; }
      .pill { display: inline-flex; align-items: center; padding: 6px 10px; border-radius: 999px; border: 1px solid #e2e8f0; font-size: 11px; font-weight: 800; background: #fff; }
      .right { text-align: right; }
      .right .line { font-size: 11px; color: #475569; margin-top: 6px; }
      .right .line b { color: #0f172a; }
      .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-top: 18px; }
      .section { break-inside: avoid; page-break-inside: avoid; }
      .section-title { letter-spacing: .14em; text-transform: uppercase; font-weight: 900; font-size: 10px; color: #475569; }
      .rule { height: 1px; background: #e2e8f0; margin-top: 8px; }
      .kv { display: flex; gap: 12px; margin-top: 8px; font-size: 12px; }
      .kv .k { width: 140px; color: #64748b; font-weight: 700; font-size: 11px; }
      .kv .v { flex: 1; color: #0f172a; font-weight: 700; font-size: 12px; }
      .muted { color: #64748b; font-size: 12px; padding: 8px 0; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
      thead th { background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #475569; text-align: left; padding: 8px 10px; }
      tbody td { border-bottom: 1px solid #f1f5f9; padding: 8px 10px; font-size: 11px; color: #0f172a; vertical-align: top; }
      tbody tr:last-child td { border-bottom: none; }
      .members { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
      .member { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; display: flex; gap: 10px; align-items: center; }
      .avatar { height: 34px; width: 34px; border-radius: 999px; border: 1px solid #e2e8f0; display: grid; place-items: center; font-weight: 900; color: #334155; font-size: 11px; background: #fff; }
      .member-name { font-weight: 900; font-size: 11px; color: #0f172a; }
      .member-role { font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #64748b; font-weight: 900; margin-top: 2px; }
      .notes { white-space: pre-wrap; font-size: 11px; color: #0f172a; margin-top: 10px; }
      .footer { margin-top: 16px; font-size: 10px; color: #64748b; }
      @media print { .no-print { display: none !important; } }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="header">
        <div>
          <div class="brand">
            <div class="logo">${logoSvg}</div>
            <div>
              <div class="title">Fire Safety</div>
              <div class="subtitle">Compliance Platform</div>
            </div>
          </div>
          <div class="wo">${escapeHtml(workOrderNumber)}</div>
          <div class="meta">Generated on ${escapeHtml(safeDateTimeLabel(new Date()))}</div>
        </div>
        <div class="right">
          <div class="pill">Status: ${escapeHtml(compactStatus((wo as any)?.status || "created"))}</div>
          <div class="line">Priority: <b>${escapeHtml(compactStatus((wo as any)?.priority || "medium"))}</b></div>
        </div>
      </div>

      <div class="grid2">
        <div class="section">
          <div class="section-title">Customer</div>
          <div class="rule"></div>
          <div style="margin-top:10px;font-size:13px;font-weight:900;">${escapeHtml(customerName)}</div>
          <div class="kv"><div class="k">Account Ref</div><div class="v">${escapeHtml((customer as any)?.account_reference || "N/A")}</div></div>
          <div class="kv"><div class="k">Contract</div><div class="v">${escapeHtml(compactStatus((customer as any)?.contract_status))}</div></div>
          <div class="kv"><div class="k">Tier</div><div class="v">${escapeHtml((customer as any)?.service_tier || "N/A")}</div></div>
          <div style="margin-top:12px;font-size:11px;font-weight:900;">Primary Contact</div>
          <div class="kv"><div class="k">Name</div><div class="v">${escapeHtml((customer as any)?.primary_contact_name || "N/A")}</div></div>
          <div class="kv"><div class="k">Email</div><div class="v">${escapeHtml((customer as any)?.primary_contact_email || "N/A")}</div></div>
          <div class="kv"><div class="k">Phone</div><div class="v">${escapeHtml((customer as any)?.primary_contact_phone || "N/A")}</div></div>
          <div class="kv"><div class="k">Address</div><div class="v">${escapeHtml(customerAddr)}</div></div>
        </div>

        <div class="section">
          <div class="section-title">Building</div>
          <div class="rule"></div>
          <div style="margin-top:10px;font-size:13px;font-weight:900;">${escapeHtml(buildingName)}</div>
          <div class="muted" style="padding:6px 0 2px 0;">${escapeHtml(buildingAddr)}</div>
          <div class="kv"><div class="k">Reference</div><div class="v">${escapeHtml((building as any)?.reference_code || "N/A")}</div></div>
          <div class="kv"><div class="k">Floors</div><div class="v">${escapeHtml(String((building as any)?.total_floors ?? (building as any)?.floor_count ?? "N/A"))}</div></div>
          <div style="margin-top:12px;font-size:11px;font-weight:900;">Work Order</div>
          <div class="kv"><div class="k">Team</div><div class="v">${escapeHtml((wo as any)?.team_name || "N/A")}</div></div>
        </div>
      </div>

      <div class="section" style="margin-top:18px;">
        <div class="section-title">Defects</div>
        <div class="rule"></div>
        <div class="muted">${escapeHtml(String(defectStats.completed))} of ${escapeHtml(String(defectStats.total))} completed</div>
        <table>
          <thead>
            <tr>
              <th style="width:46%">Description</th>
              <th style="width:18%">Component</th>
              <th style="width:18%">Severity</th>
              <th style="width:18%">Status</th>
            </tr>
          </thead>
          <tbody>
            ${defectsRows}
          </tbody>
        </table>
      </div>

      <div class="section" style="margin-top:18px;">
        <div class="section-title">Assigned Team</div>
        <div class="rule"></div>
        <div class="muted" style="padding:8px 0 0 0;">
          <b style="color:#0f172a">${escapeHtml((wo as any)?.team_name || "N/A")}</b> (${escapeHtml(String((teamMembers as any[]).length || 0))} members)
        </div>
        <div class="members">
          ${membersRows}
        </div>
      </div>

      <div class="section" style="margin-top:18px;">
        <div class="section-title">Notes</div>
        <div class="rule"></div>
        <div class="notes">${escapeHtml((wo as any)?.notes || "—")}</div>
        <div class="footer">This document is generated from Fire Safety Ops and is intended for operational use.</div>
      </div>
    </div>
    <script>
      window.addEventListener('load', () => {
        setTimeout(() => window.print(), 250);
      });
    </script>
  </body>
</html>`;

    const printWindow = window.open("about:blank", "_blank");
    if (!printWindow) {
      // Popup blocked: fallback to printing via an invisible iframe in the same tab.
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (!doc) return;
      doc.open();
      doc.write(html);
      doc.close();
      iframe.contentWindow?.focus();
      setTimeout(() => iframe.contentWindow?.print(), 350);
      setTimeout(() => iframe.remove(), 2000);
      return;
    }
    try {
      // Best-effort: detach opener to avoid reverse-tabnabbing while keeping the handle usable for document.write.
      // Some browsers may block this assignment; it's safe to ignore.
      (printWindow as any).opener = null;
    } catch {
      // ignore
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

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
            <Button
              className="bg-gray-900 hover:bg-gray-800"
              onClick={viewPdf}
            >
              <FileText className="h-4 w-4 mr-2" />
              View PDF
            </Button>
          </div>
        </div>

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
                        {woLoading ? "Loading…" : (wo as any)?.work_order_number || `WO-${workOrderId}`}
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
      </div>
    </AppLayout>
  );
}
