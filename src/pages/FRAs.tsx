import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, FileText } from "lucide-react";
import { listFRAs, FRA } from "@/services/fra";
import { FRAListStats } from "@/components/fra/FRAListStats";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const FRAs = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const navigate = useNavigate();
  const { isAdmin, isManagement, isOperations, isSiteTeam } = useAuth();
  const canStartOrManageJob = isAdmin || isManagement || isOperations || isSiteTeam;

  const { data: fras, isLoading } = useQuery<FRA[]>({
    queryKey: ["fras"],
    queryFn: () => listFRAs(),
  });

  const filteredFRAs = fras?.filter((fra) => {
    const matchesSearch =
      fra.job_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      fra.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      fra.building_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !statusFilter || fra.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    total: fras?.length || 0,
    assigned: fras?.filter((f) => f.status === "assigned").length || 0,
    inProgress: fras?.filter((f) => f.status === "in_progress").length || 0,
    completed: fras?.filter((f) => f.status === "completed").length || 0,
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed":
        return "default";
      case "in_progress":
        return "secondary";
      case "assigned":
        return "outline";
      case "on_hold":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const formatStatus = (status: string) => {
    return (
      status.replace("_", " ").charAt(0).toUpperCase() +
      status.replace("_", " ").slice(1)
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Projects</h1>
            <p className="text-muted-foreground">
              Manage and track building projects & assessments
            </p>
          </div>
          {canStartOrManageJob && (
            <Button
              onClick={() => navigate("/fra/new")}
              className="w-full sm:w-auto"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Project
            </Button>
          )}
        </div>

        <FRAListStats
          {...statusCounts}
          onFilterClick={setStatusFilter}
          activeFilter={statusFilter}
        />

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-auto sm:flex-1 sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search assessments..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9"
                />
              </div>
              {statusFilter && (
                <Badge variant="secondary" className="w-fit capitalize">
                  {formatStatus(statusFilter)}
                  <button
                    className="ml-1"
                    onClick={() => setStatusFilter(null)}
                  >
                    ×
                  </button>
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading assessments...</p>
              </div>
            ) : filteredFRAs?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No assessments found</p>
                <Button
                  variant="link"
                  onClick={() => navigate("/fra/new")}
                  className="mt-2"
                >
                  Create your first assessment
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Job No</TableHead>
                      <TableHead>Customer & Building</TableHead>
                      <TableHead>Project Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Due Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFRAs?.map((fra) => (
                      <TableRow
                        key={fra.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => navigate(`/fra/${fra.id}`)}
                      >
                        <TableCell className="font-bold">
                          {fra.job_number}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {fra.customer_name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {fra.building_name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {fra.fra_type
                            .replace("_", " ")
                            .charAt(0)
                            .toUpperCase() +
                            fra.fra_type.replace("_", " ").slice(1)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(fra.status)}>
                            {formatStatus(fra.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="w-[150px]">
                          <div className="flex flex-col gap-1">
                            <div className="flex justify-between text-[10px] text-muted-foreground">
                              <span>{fra.progress_percentage}%</span>
                            </div>
                            <Progress
                              value={fra.progress_percentage}
                              className="h-1.5"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {fra.due_date
                            ? new Date(fra.due_date).toLocaleDateString()
                            : "Not set"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default FRAs;
