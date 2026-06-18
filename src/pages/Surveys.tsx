import { useState, useMemo, useEffect } from "react";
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
import {
  listBuildingSurveysPaginated,
  BuildingSurvey,
} from "@/services/surveys";
import { getInspectionCoverage } from "@/services/dashboard";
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
  ChevronLeft,
  ChevronRight,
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
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  // Reset page to 1 when filters or sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortColumn, sortDirection]);

  // Fetch overall stats directly from backend
  const { data: statsData } = useQuery({
    queryKey: ["survey-stats"],
    queryFn: () => getInspectionCoverage(),
    refetchOnMount: true,
  });

  const stats = useMemo(() => {
    if (!statsData)
      return { draft: 0, in_progress: 0, completed: 0, submitted: 0 };
    return {
      draft: statsData.breakdown.draft || 0,
      in_progress: statsData.breakdown.in_progress || 0,
      completed: statsData.breakdown.completed || 0,
      submitted: statsData.breakdown.submitted || 0,
    };
  }, [statsData]);

  // Fetch paginated building surveys from Django API
  const {
    data: surveysData,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: [
      "building-surveys-list-paginated",
      currentPage,
      searchTerm,
      statusFilter,
      sortColumn,
      sortDirection,
    ],
    queryFn: () => {
      const params: Record<string, any> = {
        page: currentPage,
        page_size: pageSize,
      };

      if (searchTerm) params.search = searchTerm;

      if (statusFilter === "submitted") {
        params.status__in = "submitted,quotation_created";
      } else if (statusFilter !== "all") {
        params.status = statusFilter;
      }

      if (sortColumn) {
        let ordering =
          sortColumn === "building"
            ? "building__name"
            : sortColumn === "customer"
              ? "building__customer__name"
              : sortColumn === "surveyor"
                ? "surveyor_id__first_name"
                : sortColumn === "date"
                  ? "survey_date"
                  : sortColumn === "status"
                    ? "status"
                    : sortColumn === "progress"
                      ? "progress_percentage"
                      : sortColumn;
        if (sortDirection === "desc") ordering = "-" + ordering;
        params.ordering = ordering;
      }

      return listBuildingSurveysPaginated(params);
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const sortedSurveys = surveysData?.results || [];
  const totalCount = surveysData?.count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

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
              placeholder="Search by survey ID, building, customer, or surveyor..."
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
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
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
            ) : sortedSurveys.length === 0 ? (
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

            {/* Pagination Controls */}
            {totalPages > 1 && !isLoading && (
              <div className="flex items-center justify-between px-6 py-4 bg-card/50 border-t">
                <div className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium">
                    {(currentPage - 1) * pageSize + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(currentPage * pageSize, totalCount)}
                  </span>{" "}
                  of <span className="font-medium">{totalCount}</span> results
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1 || isFetching}
                    className="h-8 w-8 p-0"
                  >
                    <span className="sr-only">Previous page</span>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="text-sm font-medium px-2">
                    Page {currentPage} of {totalPages}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages || isFetching}
                    className="h-8 w-8 p-0"
                  >
                    <span className="sr-only">Next page</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Surveys;
