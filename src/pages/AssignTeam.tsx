import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, ArrowLeft, CheckCircle2, Plus } from "lucide-react";
import { format, isBefore, parseISO, startOfDay } from "date-fns";

import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ScheduleCalendar } from "@/components/common/ScheduleCalendar";
import { TeamDialog } from "@/components/teams/TeamDialog";
import { toast } from "sonner";

import { listUsers } from "@/services/users";
import { listTeamMembers, listTeams } from "@/services/teams";
import { assignWorkOrder, getWorkOrder } from "@/services/workOrders";

export default function AssignTeam() {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const workOrderId = useMemo(() => {
    return String(params.id || searchParams.get("workOrderId") || "").trim();
  }, [params.id, searchParams]);

  const [assignTo, setAssignTo] = useState<"team" | "individual">("team");
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState<{
    from?: Date;
    to?: Date;
  }>({});

  const [saved, setSaved] = useState(false);

  const { data: wo, isLoading } = useQuery({
    queryKey: ["assign-team", workOrderId, "work-order"],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["teams"],
    queryFn: async () => listTeams(),
    retry: 1,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["assign-team-site-team-users"],
    queryFn: async () => listUsers({ filter: "site_team" }),
    retry: 1,
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: ["team-members", selectedTeamId],
    queryFn: async () => {
      if (!selectedTeamId) return [];
      return await listTeamMembers(selectedTeamId);
    },
    enabled: !!selectedTeamId && assignTo === "team",
    retry: 1,
  });

  const calendarUserIds = useMemo(() => {
    if (assignTo === "individual")
      return selectedUserId ? [selectedUserId] : [];
    return teamMembers.map((m) => String((m as any).user)).filter(Boolean);
  }, [assignTo, selectedUserId, teamMembers]);

  const workOrderRecordId = wo?.id;
  const workOrderStartDate = wo?.start_date;
  const workOrderDueDate = wo?.due_date;
  const workOrderTeamId = wo?.team;
  const workOrderAssignedUserId = wo?.assigned_to;

  useEffect(() => {
    if (!workOrderRecordId) return;
    const from = workOrderStartDate
      ? parseISO(String(workOrderStartDate).slice(0, 10))
      : undefined;
    const to = workOrderDueDate
      ? parseISO(String(workOrderDueDate).slice(0, 10))
      : undefined;
    if (!from && !to) return;
    setSelectedRange({ from, to: to || undefined });
  }, [workOrderRecordId, workOrderStartDate, workOrderDueDate]);

  useEffect(() => {
    if (!workOrderRecordId) return;

    const teamId = workOrderTeamId ? String(workOrderTeamId) : "";
    const assignedUserId = workOrderAssignedUserId
      ? String(workOrderAssignedUserId)
      : "";

    if (teamId) {
      setAssignTo("team");
      setSelectedTeamId(teamId);
      setSelectedUserId("");
      setSaved(true);
      return;
    }

    if (assignedUserId) {
      setAssignTo("individual");
      setSelectedTeamId("");
      setSelectedUserId(assignedUserId);
      setSaved(true);
      return;
    }

    setSaved(false);
  }, [workOrderRecordId, workOrderTeamId, workOrderAssignedUserId]);

  const rangeLabel = useMemo(() => {
    const from = selectedRange?.from;
    const to = selectedRange?.to;
    if (!from) return "Not set";
    if (!to) return `${format(from, "dd MMM yyyy")}`;
    return `${format(from, "dd MMM yyyy")} \u2013 ${format(to, "dd MMM yyyy")}`;
  }, [selectedRange?.from, selectedRange?.to]);

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!workOrderId) throw new Error("Missing work order id");
      if (assignTo === "team" && !selectedTeamId)
        throw new Error("Select a team");
      if (assignTo === "individual" && !selectedUserId)
        throw new Error("Select an individual");

      const payload: {
        team?: string;
        assigned_to?: string;
        start_date?: string | null;
        due_date?: string | null;
      } = {};
      if (assignTo === "team") payload.team = selectedTeamId;
      if (assignTo === "individual") payload.assigned_to = selectedUserId;

      const today = startOfDay(new Date());
      const from = selectedRange?.from;
      const to = selectedRange?.to || selectedRange?.from;
      if (from && isBefore(startOfDay(from), today))
        throw new Error("Start date cannot be in the past");
      if (to && isBefore(startOfDay(to), today))
        throw new Error("Due date cannot be in the past");
      if (from) payload.start_date = format(from, "yyyy-MM-dd");
      if (to) payload.due_date = format(to, "yyyy-MM-dd");

      return await assignWorkOrder(workOrderId, payload);
    },
    onSuccess: async (res: any) => {
      await queryClient.invalidateQueries({
        queryKey: ["assign-team", workOrderId, "work-order"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["work-order-detail", workOrderId],
      });
      await queryClient.invalidateQueries({ queryKey: ["work-orders-list"] });
      await queryClient.invalidateQueries({ queryKey: ["jobs-list"] });
      setSaved(true);
      toast.success("Assignment saved");

      const email = res?._email_notification;
      if (
        email?.attempted &&
        Array.isArray(email.recipients) &&
        email.recipients.length
      ) {
        toast.success(
          `Assignment email queued for: ${email.recipients.join(", ")}`,
        );
      } else if (email?.error) {
        toast.error(email.error);
      } else if (email?.skipped_reason) {
        toast.warning(email.skipped_reason);
      }
    },
    onError: (err: any) => toast.error(err?.message || "Failed to assign"),
  });

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50 p-6 font-sans">
        <div className="mb-6">
          <div className="flex items-start gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              aria-label="Back"
              className="mt-0.5"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-gray-900" />
                <h1 className="text-[22px] font-bold text-gray-900 leading-tight">
                  Assign Work Order
                </h1>
              </div>
              <p className="text-sm text-gray-500">
                Assign the entire work order to a team or individual and review
                availability.
              </p>
            </div>
          </div>
        </div>

        {!workOrderId ? (
          <div className="bg-white border border-gray-200 rounded-lg p-8 text-sm text-gray-600 shadow-sm">
            Missing work order context. Open this page from a Work Order and
            click “Assign Team”.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-6">
              <div className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-5">
                  <div className="text-[11px] font-black tracking-tight uppercase text-gray-900">
                    Work Order Summary
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
                      <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        Work Order
                      </div>
                      <div className="mt-0.5 font-black text-gray-900">
                        {isLoading
                          ? "Loading…"
                          : wo?.work_order_number || `WO-${workOrderId}`}
                      </div>
                    </div>
                    <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
                      <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        Scheduled Dates
                      </div>
                      <div className="mt-0.5 font-black text-gray-900">
                        {rangeLabel}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        Pick dates from the calendar.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-5">
                  <div className="text-[11px] font-black tracking-tight uppercase text-gray-900">
                    Assign To
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Assign this work order to a team or an individual.
                  </p>
                  <div className="mt-4">
                    <RadioGroup
                      value={assignTo}
                      onValueChange={(v) => {
                        const mode = v === "individual" ? "individual" : "team";
                        setAssignTo(mode);
                        setSelectedTeamId("");
                        setSelectedUserId("");
                        setSaved(false);
                      }}
                      className="space-y-3"
                    >
                      <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <RadioGroupItem
                          value="team"
                          id="assign-to-team"
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <Label
                            htmlFor="assign-to-team"
                            className="text-sm font-bold text-gray-900"
                          >
                            Assign to Team
                          </Label>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Assign the entire work order to a team
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <RadioGroupItem
                          value="individual"
                          id="assign-to-individual"
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <Label
                            htmlFor="assign-to-individual"
                            className="text-sm font-bold text-gray-900"
                          >
                            Assign to Individual
                          </Label>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Assign the entire work order to an individual
                          </p>
                        </div>
                      </div>
                    </RadioGroup>
                  </div>
                </div>

                <Separator />

                <div className="p-5 space-y-4">
                  {assignTo === "team" ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Select Team</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5"
                          onClick={() => setCreateTeamOpen(true)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Create New Team
                        </Button>
                      </div>
                      <Select
                        value={selectedTeamId}
                        onValueChange={(value) => {
                          setSelectedTeamId(value);
                          setSaved(false);
                        }}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Choose a team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams.map((t: any) => (
                            <SelectItem key={t.id} value={String(t.id)}>
                              {t.name}{" "}
                              {t.member_count
                                ? `(${t.member_count} members)`
                                : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label className="text-xs">Select Individual</Label>
                      <Select
                        value={selectedUserId}
                        onValueChange={(value) => {
                          setSelectedUserId(value);
                          setSaved(false);
                        }}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Choose a person" />
                        </SelectTrigger>
                        <SelectContent>
                          {users.map((u: any) => (
                            <SelectItem
                              key={u.user_id || u.id}
                              value={String(u.user_id || u.id)}
                            >
                              {u.full_name || u.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {assignTo === "team" && selectedTeamId && (
                    <div className="space-y-2">
                      <Label className="text-xs">Team Members</Label>
                      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2 max-h-[220px] overflow-auto">
                        {teamMembers.length === 0 ? (
                          <div className="text-xs text-gray-500">
                            No members found for this team.
                          </div>
                        ) : (
                          teamMembers.map((m: any) => (
                            <div
                              key={m.id}
                              className="flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-gray-900 truncate">
                                  {m.user_name || m.user_email || m.user}
                                </div>
                                <div className="text-xs text-gray-500 truncate">
                                  {m.role}
                                </div>
                              </div>
                              <div className="text-[10px] font-semibold px-2 py-0.5 rounded bg-green-100 text-green-700 shrink-0">
                                Available
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500">
                        Need to add/remove members? Manage teams from the Teams
                        page.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => navigate("/teams")}
                      >
                        Manage Teams
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-lg bg-white border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-black tracking-tight uppercase text-gray-900">
                        Availability
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Select a start and end date for this assignment (busy
                        days are highlighted).
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-black tracking-tight uppercase text-gray-500">
                        Selected Dates
                      </div>
                      <div className="mt-1 text-xs font-bold text-gray-900">
                        {rangeLabel}
                      </div>
                      {(selectedRange?.from || selectedRange?.to) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRange({});
                            setSaved(false);
                          }}
                          className="mt-1 text-[11px] font-semibold text-blue-700 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="p-5">
                  <div className="rounded-md border border-gray-200">
                    <ScheduleCalendar
                      userIds={calendarUserIds}
                      selectable
                      minDate={new Date()}
                      selectedRange={selectedRange}
                      onSelectRange={(range) => {
                        setSelectedRange(range);
                        setSaved(false);
                      }}
                    />
                  </div>
                  {calendarUserIds.length === 0 && (
                    <p className="mt-3 text-xs text-gray-500">
                      Select a team or individual to view availability.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  className="gap-2 bg-gray-900 hover:bg-gray-800"
                  onClick={() => {
                    if (saved)
                      navigate(
                        `/work-orders/jobs/${encodeURIComponent(workOrderId)}/details`,
                      );
                    else assignMutation.mutate();
                  }}
                  disabled={assignMutation.isPending}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saved ? "Show Details" : "Save Assignment"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <TeamDialog open={createTeamOpen} onOpenChange={setCreateTeamOpen} />
    </AppLayout>
  );
}
