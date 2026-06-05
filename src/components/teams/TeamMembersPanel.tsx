import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  listTeamMembers,
  addTeamMember,
  updateTeamMember,
} from "@/services/teams";
import { listUsers } from "@/services/users";
import { AddUserDialog } from "@/components/users/AddUserDialog";
import { toast } from "sonner";
import { UserPlus, Shield, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function TeamMembersPanel({
  teamId,
  readOnly,
}: {
  teamId: string;
  readOnly: boolean;
}) {
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedRole, setSelectedRole] = useState<"member" | "leader">(
    "member",
  );
  const [addUserOpen, setAddUserOpen] = useState(false);
  const { user } = useAuth();

  const { data: members, isLoading } = useQuery({
    queryKey: ["team-members", teamId],
    queryFn: () => listTeamMembers(teamId),
  });

  const teamLeadMemberId = useMemo(() => {
    return (members || []).find((m: any) => m.role === "leader")?.id || null;
  }, [members]);

  useEffect(() => {
    if (teamLeadMemberId && selectedRole === "leader") {
      setSelectedRole("member");
    }
  }, [teamLeadMemberId, selectedRole]);

  const memberUserIdsKey = (members || [])
    .map((m: any) => m.user)
    .sort()
    .join(",");

  const { data: availableUsers } = useQuery({
    queryKey: ["available-team-users", teamId, memberUserIdsKey],
    queryFn: async () => {
      const allUsers = await listUsers({ filter: "site_team" });
      const memberUserIds = new Set((members || []).map((m: any) => m.user));
      return allUsers.filter((u: any) => !memberUserIds.has(u.id));
    },
    enabled: !!members,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      await addTeamMember(teamId, {
        user: selectedUser,
        role:
          teamLeadMemberId && selectedRole === "leader"
            ? "member"
            : selectedRole,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members", teamId] });
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      setSelectedUser("");
      toast.success("Member added");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const toggleLead = useMutation({
    mutationFn: async ({
      memberId,
      currentRole,
      existingLeaderIds,
    }: {
      memberId: string;
      currentRole: string;
      existingLeaderIds: string[];
    }) => {
      if (currentRole === "leader") {
        await updateTeamMember(teamId, memberId, { role: "member" });
        return;
      }

      // Promote this member to leader; demote any existing leader first.
      for (const leaderId of existingLeaderIds) {
        if (leaderId !== memberId) {
          await updateTeamMember(teamId, leaderId, { role: "member" });
        }
      }
      await updateTeamMember(teamId, memberId, { role: "leader" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members", teamId] });
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      toast.success("Role updated");
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="h-4 w-4" />
          Team Members
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add member */}
        {!readOnly && (
          <div className="flex gap-2">
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select user" />
              </SelectTrigger>
              <SelectContent>
                {availableUsers?.map((u: any) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name || u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedRole}
              onValueChange={(v) => setSelectedRole(v as "member" | "leader")}
            >
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="leader" disabled={!!teamLeadMemberId}>
                  Lead
                </SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="icon"
              disabled={!selectedUser || addMutation.isPending}
              onClick={() => addMutation.mutate()}
            >
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
        )}

        {(availableUsers?.length || 0) === 0 && (
          <div className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2">
            <p className="text-sm text-muted-foreground">
              No Operations/Site Team users available. Create one to add them to
              this team.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAddUserOpen(true)}
            >
              Create User
            </Button>
          </div>
        )}

        {/* Members list */}
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : members?.length === 0 ? (
          <p className="text-sm text-muted-foreground">No members yet</p>
        ) : (
          <div className="space-y-2">
            {members?.map((m: any) => {
              const isMe = m.user === Number(user?.id);

              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between py-2 px-3 rounded-md bg-muted/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {m.user_name || m.user_email}
                    </span>
                    {m.role === "leader" && (
                      <Badge variant="default" className="text-[10px]">
                        <Shield className="h-3 w-3 mr-1" />
                        Lead
                      </Badge>
                    )}
                    {isMe && (
                      <Badge variant="outline" className="ml-auto text-[10px]">
                        You
                      </Badge>
                    )}
                  </div>
                  {!readOnly && (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={toggleLead.isPending}
                        onClick={() =>
                          toggleLead.mutate({
                            memberId: m.id,
                            currentRole: m.role || "member",
                            existingLeaderIds: (members || [])
                              .filter(
                                (x: any) =>
                                  x.role === "leader" && x.id !== m.id,
                              )
                              .map((x: any) => x.id),
                          })
                        }
                      >
                        {m.role === "leader" ? "Demote" : "Make Lead"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <AddUserDialog
          open={addUserOpen}
          onOpenChange={setAddUserOpen}
          onSuccess={() => {
            queryClient.invalidateQueries({
              queryKey: ["available-team-users", teamId],
            });
            queryClient.invalidateQueries({ queryKey: ["all-users"] });
            queryClient.invalidateQueries({ queryKey: ["operations-users"] });
            toast.success("User created");
            setAddUserOpen(false);
          }}
        />
      </CardContent>
    </Card>
  );
}
