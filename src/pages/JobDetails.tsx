import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderOpen,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";

import { JobAssign } from "@/components/jobs/jobAssign";
import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  getBuilding,
  listBuildingSitePackDocuments,
} from "@/services/buildings";
import { getCustomer } from "@/services/customers";
import { listFloors } from "@/services/floors";
import { listTeamMembers } from "@/services/teams";
import { getWorkOrder, listWorkOrderDefects } from "@/services/workOrders";

type JobTab = "details" | "tasks" | "documents";

function asNumber(value: any, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function statusLabel(value: any) {
  return String(value || "pending").replace(/_/g, " ");
}

function initials(value: any) {
  const parts = String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "JD";
  return `${parts[0]?.[0] || ""}${parts.length > 1 ? parts[parts.length - 1]?.[0] || "" : parts[0]?.[1] || ""}`.toUpperCase();
}

function formatDate(value: any) {
  if (!value) return "N/A";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return "N/A";
  return dt.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function detailValue(...values: any[]) {
  for (const value of values) {
    const text = String(value || "").trim();
    if (text) return text;
  }
  return "N/A";
}

function fileName(doc: any) {
  return doc?.file_name || doc?.name || doc?.label || "Site pack document";
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="text-center">
      <div className="text-[10px] font-semibold text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-bold text-slate-950">{value}</div>
    </div>
  );
}

function SectionCard({
  icon,
  title,
  action,
  children,
  className,
}: {
  icon: ReactNode;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("border-slate-200 bg-white shadow-sm", className)}>
      <CardContent className="relative p-5">
        {action && <div className="absolute right-4 top-4">{action}</div>}
        <div className="mb-5 flex items-center gap-3 pr-10">
          <h2 className="flex items-center gap-3 text-sm font-bold text-slate-950">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-950">
              {icon}
            </span>
            {title}
          </h2>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold text-slate-500">{label}</div>
        <div className="mt-1 whitespace-pre-line text-xs font-bold text-slate-900">
          {value}
        </div>
      </div>
    </div>
  );
}

function TeamMemberRow({ member }: { member: any }) {
  const name = detailValue(member?.user_name, member?.name, member?.user_email);
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-950 text-[10px] font-bold text-white">
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-bold text-slate-950">{name}</div>
        <div className="truncate text-[10px] font-medium capitalize text-slate-500">
          {statusLabel(member?.role || "member")}
        </div>
      </div>
      {(member?.phone || member?.user_phone) && (
        <div className="hidden shrink-0 text-xs font-semibold text-slate-500 sm:block">
          {member?.phone || member?.user_phone}
        </div>
      )}
    </div>
  );
}

export default function JobDetails() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const workOrderId = String(id || "").trim();
  const [activeTab, setActiveTab] = useState<JobTab>("details");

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

  const { data: floors = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "floors", buildingId],
    queryFn: async () => listFloors({ building: buildingId }),
    enabled: !!buildingId,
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

  const { data: sitePacks = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "site-packs", buildingId],
    queryFn: async () => listBuildingSitePackDocuments(buildingId),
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

  const totalFloors =
    floors.length || asNumber((building as any)?.total_floors);
  const totalAssets = asNumber((building as any)?.asset_count);
  const address = [
    (building as any)?.address,
    (building as any)?.city,
    (building as any)?.postcode,
  ]
    .filter(Boolean)
    .join(", ");
  const jobNumber =
    (wo as any)?.work_order_number ||
    (wo as any)?.job_number ||
    `JOB-${workOrderId}`;
  const createdDate = formatDate((wo as any)?.created_at);
  const createdTime = (wo as any)?.created_at
    ? new Date((wo as any).created_at).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  const priority = statusLabel((wo as any)?.priority || "medium");
  const dueDate = formatDate((wo as any)?.due_date);
  const jobType = statusLabel(
    (wo as any)?.job_type || (wo as any)?.type || "inspection",
  );
  const assignedTeam = detailValue((wo as any)?.team_name, (wo as any)?.team);
  const customerName = detailValue(
    (customer as any)?.name,
    (wo as any)?.customer_name,
  );
  const customerPhone = detailValue(
    (customer as any)?.phone,
    (customer as any)?.contact_phone,
    (customer as any)?.primary_contact_phone,
  );
  const customerEmail = detailValue(
    (customer as any)?.email,
    (customer as any)?.contact_email,
    (customer as any)?.primary_contact_email,
  );
  const customerAddress = detailValue((customer as any)?.address);
  const buildingName = detailValue(
    (building as any)?.name,
    (wo as any)?.building_name,
  );
  const buildingCode = detailValue(
    (building as any)?.reference_code,
    (building as any)?.building_code,
    (wo as any)?.building_code,
  );
  const teamLead =
    (teamMembers as any[]).find((member) =>
      String(member?.role || "")
        .toLowerCase()
        .includes("lead"),
    ) || (teamMembers as any[])[0];

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50 p-6 font-sans">
        <div className="mb-5">
          <h1 className="text-2xl font-bold leading-tight text-slate-950">
            Job
          </h1>
          <p className="text-sm font-medium text-slate-500">
            Detailed overview of the job assigned to you.
          </p>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as JobTab)}
          className="mt-4"
        >
          <TabsList className="h-auto w-full justify-start rounded-none border-b border-slate-200 bg-transparent p-0">
            {[
              ["details", "Job Detail"],
              ["tasks", "Task"],
              ["documents", "Documents"],
            ].map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 text-xs font-bold text-slate-500 shadow-none data-[state=active]:border-slate-950 data-[state=active]:bg-transparent data-[state=active]:text-slate-950 data-[state=active]:shadow-none"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="details" className="mt-5">
            <div className="space-y-4">
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardContent className="grid gap-5 p-5 lg:grid-cols-[280px_repeat(4,minmax(0,1fr))] lg:items-center">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-slate-950 text-white shadow-sm">
                      <ClipboardList className="h-7 w-7" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-slate-950">
                        {woLoading ? "Loading..." : jobNumber}
                      </h2>
                      <Badge className="mt-1 border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-50">
                        {statusLabel((wo as any)?.status || "in progress")}
                      </Badge>
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        Created on {createdDate}
                        {createdTime ? `, ${createdTime}` : ""}
                      </p>
                    </div>
                  </div>
                  <Metric label="Priority" value={priority} />
                  <Metric label="Due Date" value={dueDate} />
                  <Metric label="Job Type" value={jobType} />
                  <Metric label="Assigned To" value={assignedTeam} />
                </CardContent>
              </Card>

              <div className="grid gap-4 xl:grid-cols-3">
                <SectionCard
                  icon={<User className="h-4 w-4" />}
                  title="Customer Details"
                  action={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-950 hover:bg-slate-50"
                      onClick={() =>
                        customerId && navigate(`/customers/${customerId}`)
                      }
                      disabled={!customerId}
                      aria-label="View customer"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  }
                >
                  <div className="space-y-4">
                    <InfoRow
                      icon={<User className="h-4 w-4" />}
                      label="Customer Name"
                      value={customerName}
                    />
                    <InfoRow
                      icon={<Phone className="h-4 w-4" />}
                      label="Phone"
                      value={customerPhone}
                    />
                    <InfoRow
                      icon={<Mail className="h-4 w-4" />}
                      label="Email"
                      value={customerEmail}
                    />
                    <InfoRow
                      icon={<MapPin className="h-4 w-4" />}
                      label="Address"
                      value={customerAddress}
                    />
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<Building2 className="h-4 w-4" />}
                  title="Building Details"
                  action={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-950 hover:bg-slate-50"
                      onClick={() =>
                        buildingId && navigate(`/buildings/${buildingId}`)
                      }
                      disabled={!buildingId}
                      aria-label="View building"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  }
                >
                  <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_160px]">
                    <div className="space-y-4">
                      <InfoRow
                        icon={<Building2 className="h-4 w-4" />}
                        label="Building Name"
                        value={buildingName}
                      />
                      <InfoRow
                        icon={<FileText className="h-4 w-4" />}
                        label="Building Code"
                        value={buildingCode}
                      />
                      <InfoRow
                        icon={<ShieldCheck className="h-4 w-4" />}
                        label="Building Type"
                        value={detailValue((building as any)?.building_type)}
                      />
                      <InfoRow
                        icon={<CalendarDays className="h-4 w-4" />}
                        label="Construction Year"
                        value={detailValue((building as any)?.year_built)}
                      />
                      <InfoRow
                        icon={<MapPin className="h-4 w-4" />}
                        label="Address"
                        value={address || "N/A"}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                      <Metric
                        label="Total Floors"
                        value={totalFloors || "N/A"}
                      />
                      <Metric
                        label="Total Assets"
                        value={totalAssets || "N/A"}
                      />
                    </div>
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<Users className="h-4 w-4" />}
                  title="Team Details"
                  action={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-950 hover:bg-slate-50"
                      onClick={() => navigate("/teams")}
                      aria-label="View team"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  }
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <InfoRow
                        icon={<Users className="h-4 w-4" />}
                        label="Team Name"
                        value={assignedTeam}
                      />
                      <Badge variant="secondary" className="shrink-0">
                        {teamMembers.length} Members
                      </Badge>
                    </div>
                    {teamLead && (
                      <div>
                        <div className="mb-2 text-[10px] font-semibold text-slate-500">
                          Team Lead
                        </div>
                        <TeamMemberRow member={teamLead} />
                      </div>
                    )}
                    <div>
                      <div className="mb-2 text-[10px] font-semibold text-slate-500">
                        Members
                      </div>
                      <div className="space-y-3">
                        {(teamMembers as any[])
                          .filter((member) => member?.id !== teamLead?.id)
                          .slice(0, 4)
                          .map((member) => (
                            <TeamMemberRow key={member.id} member={member} />
                          ))}
                        {teamMembers.length === 0 && (
                          <p className="text-xs font-medium text-slate-500">
                            No team members assigned.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </SectionCard>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="tasks" className="mt-5">
            <JobAssign
              workOrderId={workOrderId}
              defects={defects as any}
              members={teamMembers}
            />
          </TabsContent>

          <TabsContent value="documents" className="mt-5">
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                    <FolderOpen className="h-4 w-4 text-slate-950" />
                    Site Pack Documents
                  </h2>
                  <Badge variant="secondary" className="font-bold">
                    {sitePacks.length} Files
                  </Badge>
                </div>

                {sitePacks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                    No site pack documents found for this work order building.
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {sitePacks.map((doc: any) => (
                      <a
                        key={doc.id}
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 transition hover:border-slate-950 hover:bg-slate-50"
                      >
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-950">
                            {fileName(doc)}
                          </div>
                          <div className="mt-1 truncate text-xs font-medium text-slate-500">
                            {doc.label || doc.key || "Site pack"}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
