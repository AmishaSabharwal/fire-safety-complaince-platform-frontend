import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listBuildingSurveys, BuildingSurvey } from "@/services/surveys";
import {
  ClipboardCheck,
  Search,
  Loader2,
  Calendar,
  Eye,
  Play,
  FileText,
  CheckCircle,
  Pause,
} from "lucide-react";
import {
  SortableTableHead,
  useSort,
} from "@/components/ui/sortable-table-head";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const surveyStatusBadge = (status: string) => {
  const variants: Record<
    string,
    "default" | "secondary" | "destructive" | "outline"
  > = {
    draft: "secondary",
    in_progress: "outline",
    completed: "default",
    submitted: "default",
    quotation_created: "secondary",
    work_order_created: "secondary",
  };
  return variants[status] || "secondary";
};

const surveyStatusBadgeClassName = (status: string) => {
  if (status === "submitted")
    return "bg-black text-white dark:bg-white dark:text-black border-transparent";
  if (status === "quotation_created")
    return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-transparent";
  if (status === "work_order_created")
    return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-transparent";
  return "";
};

const statusLabel = (status: string) => {
  const labels: Record<string, string> = {
    draft: "Draft",
    in_progress: "In Progress",
    completed: "Completed",
    submitted: "Submitted",
    quotation_created: "Quotation Created",
    work_order_created: "Work Order Created",
  };
  return labels[status] || status;
};

const getPrimarySurveyAction = (survey: BuildingSurvey) => {
  if (survey.status === "draft") {
    return {
      label: "Execute",
      icon: Play,
      title: "Start Survey",
      onClickPath: `/building-survey/${survey.id}`,
    };
  }

  if (survey.status === "in_progress") {
    return {
      label: "Execute",
      icon: Pause,
      title: "Complete Survey",
      onClickPath: `/building-survey/${survey.id}`,
    };
  }

  if (survey.status === "completed") {
    return {
      label: "Review",
      icon: CheckCircle,
      title: "Submit Survey",
      onClickPath: `/building-survey/${survey.id}`,
    };
  }

  if (
    survey.status === "submitted" ||
    survey.status === "quotation_created" ||
    survey.status === "work_order_created"
  ) {
    return {
      label: "Report",
      icon: FileText,
      title: "View Report",
      onClickPath: `/building-survey/${survey.id}/report`,
    };
  }

  return {
    label: "View",
    icon: Eye,
    title: "View Detail",
    onClickPath: `/building-survey/${survey.id}`,
  };
};

const Surveys = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { sortColumn, sortDirection, handleSort } = useSort("date");
  const { isFinance } = useAuth();

  // Fetch building surveys from Django API
  const { data: surveys, isLoading } = useQuery({
    queryKey: ["building-surveys-list"],
    queryFn: () => listBuildingSurveys(),
  });

  // Filter surveys
  const filteredSurveys = useMemo(() => {
    return (
      surveys?.filter((survey) => {
        if (isFinance && survey.status !== "submitted") {
          return false;
        }

        const matchesSearch =
          survey.building_name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          survey.customer_name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          survey.surveyor_name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase());

        let matchesStatus =
          statusFilter === "all" || survey.status === statusFilter;

        // Handle special grouping for 'submitted' which includes work orders
        if (statusFilter === "submitted") {
          matchesStatus =
            survey.status === "submitted" ||
            survey.status === "quotation_created" ||
            survey.status === "work_order_created";
        }

        return matchesSearch && matchesStatus;
      }) || []
    );
  }, [surveys, searchTerm, statusFilter]);

  // Sort filtered surveys
  const sortedSurveys = useMemo(() => {
    const sorted = [...filteredSurveys];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortColumn) {
        case "building":
          cmp = (a.building_name || "").localeCompare(b.building_name || "");
          break;
        case "customer":
          cmp = (a.customer_name || "").localeCompare(b.customer_name || "");
          break;
        case "surveyor":
          cmp = (a.surveyor_name || "").localeCompare(b.surveyor_name || "");
          break;
        case "date":
          cmp =
            new Date(a.survey_date).getTime() -
            new Date(b.survey_date).getTime();
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        case "progress":
          cmp = (a.progress_percentage || 0) - (b.progress_percentage || 0);
          break;
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [filteredSurveys, sortColumn, sortDirection]);

  // Summary stats for the cards
  const stats = useMemo(() => {
    const counts = { draft: 0, in_progress: 0, completed: 0, submitted: 0 };
    surveys?.forEach((s) => {
      if (s.status === "draft") counts.draft++;
      else if (s.status === "in_progress") counts.in_progress++;
      else if (s.status === "completed") counts.completed++;
      else if (
        s.status === "submitted" ||
        s.status === "quotation_created" ||
        s.status === "work_order_created"
      )
        counts.submitted++;
    });
    return counts;
  }, [surveys]);

  const toggleStatusFilter = (status: string) => {
    setStatusFilter((prev) => (prev === status ? "all" : status));
  };

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
              <ClipboardCheck className="h-6 w-6" />
              Building Surveys
            </h1>
            <p className="text-muted-foreground">
              Fire door inspection surveys by building
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by building, customer, or surveyor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full lg:w-52">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 md:gap-4">
          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-primary/50",
              statusFilter === "draft" &&
                "border-primary bg-primary/5 ring-1 ring-primary",
            )}
            onClick={() => toggleStatusFilter("draft")}
          >
            <CardContent className="p-6">
              <div className="text-3xl font-bold">{stats.draft}</div>
              <p className="text-sm text-muted-foreground mt-1">Draft</p>
            </CardContent>
          </Card>
          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-primary/50",
              statusFilter === "in_progress" &&
                "border-primary bg-primary/5 ring-1 ring-primary",
            )}
            onClick={() => toggleStatusFilter("in_progress")}
          >
            <CardContent className="p-6">
              <div className="text-3xl font-bold">{stats.in_progress}</div>
              <p className="text-sm text-muted-foreground mt-1">In Progress</p>
            </CardContent>
          </Card>
          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-primary/50",
              statusFilter === "completed" &&
                "border-primary bg-primary/5 ring-1 ring-primary",
            )}
            onClick={() => toggleStatusFilter("completed")}
          >
            <CardContent className="p-6">
              <div className="text-3xl font-bold text-primary">
                {stats.completed}
              </div>
              <p className="text-sm text-muted-foreground mt-1">Completed</p>
            </CardContent>
          </Card>
          <Card
            className={cn(
              "cursor-pointer transition-all hover:border-primary/50",
              statusFilter === "submitted" &&
                "border-primary bg-primary/5 ring-1 ring-primary",
            )}
            onClick={() => toggleStatusFilter("submitted")}
          >
            <CardContent className="p-6">
              <div className="text-3xl font-bold">{stats.submitted}</div>
              <p className="text-sm text-muted-foreground mt-1">Submitted</p>
            </CardContent>
          </Card>
        </div>

        {/* Surveys Table */}
        <Card className="border-none shadow-none bg-transparent">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSurveys.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground border rounded-xl bg-card">
                No building surveys found matching your criteria.
              </div>
            ) : (
              <div className="rounded-xl border bg-card overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <SortableTableHead
                        column="survey_id"
                        label="Survey ID"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="building"
                        label="Building"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="customer"
                        label="Customer"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="surveyor"
                        label="Surveyor"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="date"
                        label="Date"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="progress"
                        label="Progress"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <SortableTableHead
                        column="status"
                        label="Status"
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                      />
                      <TableHead className="text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedSurveys.map((survey) => {
                      const primaryAction = getPrimarySurveyAction(survey);
                      return (
                        <TableRow
                          key={survey.id}
                          className="hover:bg-muted/20 transition-colors"
                        >
                          <TableCell className="font-medium">
                            {survey.id || "—"}
                          </TableCell>
                          <TableCell className="font-medium">
                            {survey.building_name || "—"}
                          </TableCell>
                          <TableCell>{survey.customer_name || "—"}</TableCell>
                          <TableCell>
                            {survey.surveyor_name || (
                              <span className="text-muted-foreground italic">
                                Unassigned
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Calendar className="h-3.5 w-3.5" />
                              {survey.survey_date
                                ? format(
                                    parseISO(survey.survey_date),
                                    "dd MMM yyyy",
                                  )
                                : "—"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-medium">
                              {survey.surveyed_assets || 0}/
                              {survey.total_assets || 0} doors
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={surveyStatusBadge(survey.status)}
                              className={cn(
                                "px-2.5 py-0.5",
                                surveyStatusBadgeClassName(survey.status),
                              )}
                            >
                              {statusLabel(survey.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-center gap-6">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() =>
                                  navigate(primaryAction.onClickPath)
                                }
                                title={primaryAction.title}
                              >
                                <primaryAction.icon className="h-4 w-4 " />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() =>
                                  navigate(`/building-survey/${survey.id}`)
                                }
                                title="View Detail"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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

export default Surveys;
