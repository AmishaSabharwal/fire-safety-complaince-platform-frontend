import { useQuery } from "@tanstack/react-query";
import { getTeam, listTeamMembers } from "@/services/teams";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Users, Mail, UserCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { AvailabilityCalendar } from "@/components/common/AvailabilityCalendar";

interface WorkOrderTeamTabProps {
  teamId: string | null;
  assignedTo: string | null;
}

export function WorkOrderTeamTab({
  teamId,
  assignedTo,
}: WorkOrderTeamTabProps) {
  const { data: teamInfo } = useQuery({
    queryKey: ["wo-team-info", teamId],
    queryFn: async () => {
      if (!teamId) return null;
      try {
        return await getTeam(teamId);
      } catch {
        return null;
      }
    },
    enabled: !!teamId,
  });

  const { data: members = [] } = useQuery({
    queryKey: ["wo-team-members", teamId],
    queryFn: async () => {
      if (!teamId) return [];
      const data = await listTeamMembers(teamId);
      return data.map((m: any) => ({
        user_id: m.user,
        role: m.role,
        full_name: m.user_name,
        email: m.user_email,
      }));
    },
    enabled: !!teamId,
  });

  const { data: assignedProfile } = useQuery({
    queryKey: ["wo-assigned-profile-tab", assignedTo],
    queryFn: async () => {
      if (!assignedTo) return null;
      try {
        const res = await api.get<{ data: any }>(`/api/users/${assignedTo}/`);
        return res.data;
      } catch {
        return null;
      }
    },
    enabled: !!assignedTo && !teamId,
  });

  const calendarUserIds = teamId
    ? members.map((m) => m.user_id)
    : assignedTo
      ? [assignedTo]
      : [];

  if (!teamId && !assignedTo) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        No team or person assigned yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Team / Individual Info */}
      {teamId && teamInfo ? (
        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">{teamInfo.name}</h3>
            </div>
            <Link to="/teams" className="text-xs text-primary hover:underline">
              View Teams
            </Link>
          </div>
          {teamInfo.description && (
            <p className="text-xs text-muted-foreground mb-3">
              {teamInfo.description}
            </p>
          )}
          <div className="divide-y">
            {members.map((m) => (
              <div
                key={m.user_id}
                className="flex items-center justify-between py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center">
                    <UserCircle className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {m.full_name || m.email || "Unknown"}
                    </p>
                    {m.email && (
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    )}
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {m.role === "leader" ? "Team Lead" : "Member"}
                </Badge>
              </div>
            ))}
            {members.length === 0 && (
              <p className="text-xs text-muted-foreground py-2">
                No members in this team.
              </p>
            )}
          </div>
        </div>
      ) : assignedProfile ? (
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 mb-2">
            <UserCircle className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Assigned Individual</h3>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center">
              <UserCircle className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {assignedProfile.full_name || "Unknown"}
              </p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Mail className="h-3 w-3" />
                {assignedProfile.email}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Availability Calendar */}
      {calendarUserIds.length > 0 && (
        <div className="rounded-lg border p-4">
          <h3 className="text-xs font-medium text-muted-foreground mb-3">
            Availability
          </h3>
          <AvailabilityCalendar userIds={calendarUserIds} mode="display" />
        </div>
      )}
    </div>
  );
}
