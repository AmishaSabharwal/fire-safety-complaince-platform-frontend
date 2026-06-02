import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listTeams } from "@/services/teams";
import { Users, Plus, Loader2 } from "lucide-react";
import { TeamDialog } from "@/components/teams/TeamDialog";
import { TeamMembersDialog } from "@/components/teams/TeamMembersDialog";
import { useAuth } from "@/hooks/useAuth";

export default function Teams() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<any>(null);
  const [membersDialogOpen, setMembersDialogOpen] = useState(false);
  const [membersTeam, setMembersTeam] = useState<any>(null);
  const { canCreate, canEdit } = useAuth();
  const canManage = canCreate("teams") || canEdit("teams");

  const { data: teams, isLoading } = useQuery({
    queryKey: ["teams"],
    queryFn: () => listTeams(),
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6" />
              Teams
            </h1>
            <p className="text-muted-foreground">
              Manage site teams for work order allocation
            </p>
          </div>
          {canManage && (
            <Button
              onClick={() => {
                setEditingTeam(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              New Team
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams?.map((team: any) => (
              <Card
                key={team.id}
                className="cursor-pointer transition-colors hover:border-primary"
                onClick={() => {
                  if (!canManage) return;
                  setMembersTeam(team);
                  setMembersDialogOpen(true);
                }}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{team.name}</CardTitle>
                    <Badge variant="secondary">
                      {team.member_count || 0} members
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {team.description || "No description"}
                  </p>
                  {canManage && (
                    <div className="flex gap-2 mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTeam(team);
                          setDialogOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {teams?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No teams yet. Create your first team to get started.</p>
              </div>
            )}
          </div>
        )}

        <TeamMembersDialog
          open={membersDialogOpen}
          onOpenChange={(open) => {
            setMembersDialogOpen(open);
            if (!open) setMembersTeam(null);
          }}
          team={membersTeam}
        />

        <TeamDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          team={editingTeam}
        />
      </div>
    </AppLayout>
  );
}
