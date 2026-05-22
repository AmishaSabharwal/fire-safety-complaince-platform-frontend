import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Users as UsersIcon } from "lucide-react";
import { listUsers, updateUserRole } from "@/services/users";
import { useToast } from "@/hooks/use-toast";
import { AddUserDialog } from "@/components/users/AddUserDialog";

type AppRole =
  | "admin"
  | "management"
  | "surveyor"
  | "compliance_officer"
  | "operations"
  | "site_team";

const Users = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ["all-users"],
    queryFn: () => listUsers(),
  });

  const getUserRole = (user: any): AppRole | undefined => {
    return user.role || user.roles?.[0];
  };

  const handleChangeRole = async (userId: string, newRole: AppRole) => {
    try {
      await updateUserRole(userId, newRole);
      toast({ title: "Role updated" });
      // Invalidate all queries that depend on user data to reflect changes everywhere
      await queryClient.invalidateQueries({ queryKey: ["all-users"] });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: ["surveyors"] });
      await queryClient.invalidateQueries({ queryKey: ["operations-users"] });
      await queryClient.invalidateQueries({
        queryKey: ["available-team-users"],
        exact: false,
      });
      await queryClient.invalidateQueries({ queryKey: ["surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["building-surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["team-members"] });
      await queryClient.invalidateQueries({ queryKey: ["teams"] });
      await queryClient.invalidateQueries({ queryKey: ["work-orders"] });
      await queryClient.invalidateQueries({ queryKey: ["quotations"] });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const formatRole = (role: string) => {
    return role
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const allRoleOptions: AppRole[] = [
    "admin",
    "management",
    "surveyor",
    "compliance_officer",
    "operations",
    "site_team" as AppRole,
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">User Management</h1>
            <p className="text-muted-foreground">
              Manage team members and their roles
            </p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add User
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Team Members</CardTitle>
            <CardDescription>
              Assign roles to control access to different features
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading users...</p>
              </div>
            ) : users?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <UsersIcon className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No users found</p>
              </div>
            ) : (
              <>
                {/* Mobile: stacked cards (no horizontal scroll) */}
                <div className="space-y-3 sm:hidden">
                  {users?.map((u) => {
                    const currentRole = getUserRole(u);

                    return (
                      <div
                        key={u.id}
                        className="rounded-lg border bg-background p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-medium leading-6">
                              {u.full_name || "Unnamed"}
                            </div>
                            <div className="text-sm text-muted-foreground truncate">
                              {u.email}
                            </div>
                          </div>
                          {currentRole && (
                            <Badge variant="secondary" className="shrink-0">
                              {formatRole(currentRole)}
                            </Badge>
                          )}
                        </div>

                        <div className="mt-3">
                          <Select
                            value={currentRole || ""}
                            onValueChange={(value) =>
                              handleChangeRole(u.id, value as AppRole)
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Assign role..." />
                            </SelectTrigger>
                            <SelectContent>
                              {allRoleOptions.map((role) => (
                                <SelectItem key={role} value={role}>
                                  {formatRole(role)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop/Tablet: table */}
                <div className="hidden sm:block w-full overflow-x-auto">
                  <Table className="min-w-[640px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead className="whitespace-nowrap">
                          Role
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users?.map((u) => {
                        const currentRole = getUserRole(u);

                        return (
                          <TableRow key={u.id}>
                            <TableCell className="font-medium">
                              {u.full_name || "Unnamed"}
                            </TableCell>
                            <TableCell className="max-w-[520px]">
                              <span className="block truncate">{u.email}</span>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <Select
                                value={currentRole || ""}
                                onValueChange={(value) =>
                                  handleChangeRole(u.id, value as AppRole)
                                }
                              >
                                <SelectTrigger className="w-44">
                                  <SelectValue placeholder="Assign role..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {allRoleOptions.map((role) => (
                                    <SelectItem key={role} value={role}>
                                      {formatRole(role)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <AddUserDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["all-users"] });
          queryClient.invalidateQueries({ queryKey: ["users"] });
          queryClient.invalidateQueries({ queryKey: ["surveyors"] });
          queryClient.invalidateQueries({ queryKey: ["operations-users"] });
          queryClient.invalidateQueries({
            queryKey: ["available-team-users"],
            exact: false,
          });
          setDialogOpen(false);
        }}
      />
    </AppLayout>
  );
};

export default Users;
