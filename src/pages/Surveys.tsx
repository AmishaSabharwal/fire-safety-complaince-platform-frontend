import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  ClipboardCheck, Search, Loader2, Calendar, Building, Eye, Play, FileText, FileSignature
} from "lucide-react";
import { SortableTableHead, useSort } from "@/components/ui/sortable-table-head";
import { format, parseISO } from "date-fns";
import { listQuotations } from "@/services/quotations";
import { toast } from "sonner";

const surveyStatusBadge = (status: string) => {
  const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    draft: "secondary",
    in_progress: "outline",
    completed: "default",
    submitted: "default",
    work_order_created: "secondary",
  };
  return variants[status] || "secondary";
};

const surveyStatusBadgeClassName = (status: string) => {
  if (status === "submitted") return "bg-black text-white dark:bg-white dark:text-black border-transparent";
  if (status === "work_order_created") return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-transparent";
  return "";
};

const statusLabel = (status: string) => {
  const labels: Record<string, string> = {
    draft: "Draft",
    in_progress: "In Progress",
    completed: "Completed",
    submitted: "Submitted",
    work_order_created: "Work Order Created",
  };
  return labels[status] || status;
};

const getPrimarySurveyAction = (survey: BuildingSurvey) => {
  if (survey.status === "draft" || survey.status === "in_progress" || survey.status === "completed") {
    return {
      label: survey.status === "completed" ? "Review Survey" : "Continue Survey",
      icon: Play,
      title: "Continue Survey",
      onClickPath: `/building-survey/${survey.id}`,
    };
  }

  if (survey.status === "submitted") {
    return {
      label: "View Report",
      icon: FileText,
      title: "View Report",
      onClickPath: `/building-survey/${survey.id}/report`,
    };
  }

  return null;
};

const Surveys = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [customerFilter, setCustomerFilter] = useState<string>("all");
  const { sortColumn, sortDirection, handleSort } = useSort("date");

  // Fetch all building surveys from Django API
  const { data: surveys, isLoading } = useQuery({
    queryKey: ["building-surveys-list"],
    queryFn: () => listBuildingSurveys(),
  });

  const customers = useMemo(() => {
    return surveys?.reduce((acc: { id: string; name: string }[], s) => {
      const customerName = s.customer_name;
      if (customerName && !acc.find(c => c.name === customerName)) {
        acc.push({ id: customerName, name: customerName });
      }
      return acc;
    }, []) || [];
  }, [surveys]);

  // Filter surveys
  const filteredSurveys = useMemo(() => {
    return surveys?.filter((survey) => {
      const matchesSearch =
        survey.building_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        survey.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        survey.surveyor_name?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "all" || survey.status === statusFilter;
      const matchesCustomer = customerFilter === "all" || survey.customer_name === customerFilter;

      return matchesSearch && matchesStatus && matchesCustomer;
    }) || [];
  }, [surveys, searchTerm, statusFilter, customerFilter]);

  // Sort filtered surveys
  const sortedSurveys = useMemo(() => {
    const sorted = [...filteredSurveys];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortColumn) {
        case "building": cmp = (a.building_name || "").localeCompare(b.building_name || ""); break;
        case "customer": cmp = (a.customer_name || "").localeCompare(b.customer_name || ""); break;
        case "surveyor": cmp = (a.surveyor_name || "").localeCompare(b.surveyor_name || ""); break;
        case "date": cmp = parseISO(a.survey_date).getTime() - parseISO(b.survey_date).getTime(); break;
        case "progress": cmp = ((a.surveyed_assets || 0) / (a.total_assets || 1)) - ((b.surveyed_assets || 0) / (b.total_assets || 1)); break;
        case "status": cmp = a.status.localeCompare(b.status); break;
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [filteredSurveys, sortColumn, sortDirection]);

  // Calculate summary stats
  const groupedByStatus = useMemo(() => ({
    draft: filteredSurveys.filter((s) => s.status === "draft"),
    in_progress: filteredSurveys.filter((s) => s.status === "in_progress"),
    completed: filteredSurveys.filter((s) => s.status === "completed"),
    submitted: filteredSurveys.filter((s) => s.status === "submitted"),
  }), [filteredSurveys]);

  const handleViewQuotation = async (survey: BuildingSurvey) => {
    try {
      const quotations = await listQuotations({ building_survey: survey.id });
      if (!quotations?.length) {
        toast.error("No quotation found for this survey.");
        return;
      }
      navigate(`/quotations/${quotations[0].id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load quotation.";
      toast.error(message);
    }
  };

  const renderSurveyActions = (survey: BuildingSurvey, compact = false) => {
    const primaryAction = getPrimarySurveyAction(survey);

    return (
      <div className={`flex items-center gap-2 ${compact ? "w-full" : "justify-end"}`}>
        {primaryAction && (
          <Button
            variant={compact ? "outline" : "ghost"}
            size="sm"
            className={compact ? "flex-1" : undefined}
            onClick={() => navigate(primaryAction.onClickPath)}
            title={primaryAction.title}
          >
            <primaryAction.icon className="h-4 w-4" />
            {compact ? <span>{primaryAction.label}</span> : null}
          </Button>
        )}
        {survey.status === "work_order_created" && (
          <Button
            variant={compact ? "outline" : "ghost"}
            size="sm"
            className={compact ? "flex-1" : undefined}
            onClick={() => handleViewQuotation(survey)}
            title="View Quotation"
          >
            <FileSignature className="h-4 w-4" />
            {compact ? <span>View Quotation</span> : null}
          </Button>
        )}
        <Button
          variant={compact ? "default" : "ghost"}
          size="sm"
          className={compact ? "flex-1" : undefined}
          onClick={() => navigate(`/buildings/${survey.building}`)}
          title="View Building"
        >
          <Eye className="h-4 w-4" />
          {compact ? <span>View Building</span> : null}
        </Button>
      </div>
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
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
          <Button className="w-full sm:w-auto" onClick={() => navigate("/building-survey")}>
            <Building className="h-4 w-4 mr-2" />
            Start New Survey
          </Button>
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
          <Select value={customerFilter} onValueChange={setCustomerFilter}>
            <SelectTrigger className="w-full lg:w-52">
              <SelectValue placeholder="Customer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Customers</SelectItem>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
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
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{groupedByStatus.draft.length}</div>
              <p className="text-sm text-muted-foreground">Draft</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{groupedByStatus.in_progress.length}</div>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-primary">{groupedByStatus.completed.length}</div>
              <p className="text-sm text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{groupedByStatus.submitted.length}</div>
              <p className="text-sm text-muted-foreground">Submitted</p>
            </CardContent>
          </Card>
        </div>

        {/* Surveys Table */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Building className="h-4 w-4" />
              All Building Surveys ({filteredSurveys.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSurveys.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No surveys found matching your criteria.
              </div>
            ) : (
              <>
                <div className="grid gap-3 lg:hidden">
                  {sortedSurveys.map((survey) => (
                    <Card key={survey.id} className="border-border/70 shadow-none">
                      <CardContent className="space-y-4 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-semibold">
                              {survey.building_name || "—"}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {survey.customer_name || "—"}
                            </p>
                          </div>
                          <Badge
                            variant={surveyStatusBadge(survey.status)}
                            className={surveyStatusBadgeClassName(survey.status)}
                          >
                            {statusLabel(survey.status)}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="space-y-1">
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">Surveyor</p>
                            <p className="font-medium">{survey.surveyor_name || "—"}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">Progress</p>
                            <p className="font-medium">
                              {survey.surveyed_assets || 0}/{survey.total_assets || 0} doors
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          {format(parseISO(survey.survey_date), "dd MMM yyyy")}
                        </div>

                        {renderSurveyActions(survey, true)}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="hidden overflow-x-auto lg:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <SortableTableHead column="building" label="Building" sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
                        <SortableTableHead column="customer" label="Customer" sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
                        <SortableTableHead column="surveyor" label="Surveyor" sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
                        <SortableTableHead column="date" label="Date" sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
                        <SortableTableHead column="progress" label="Progress" sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
                        <SortableTableHead column="status" label="Status" sortColumn={sortColumn} sortDirection={sortDirection} onSort={handleSort} />
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedSurveys.map((survey) => (
                        <TableRow key={survey.id}>
                          <TableCell className="font-medium">
                            {survey.building_name || "—"}
                          </TableCell>
                          <TableCell>
                            {survey.customer_name || "—"}
                          </TableCell>
                          <TableCell>
                            {survey.surveyor_name || "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {format(parseISO(survey.survey_date), "dd MMM yyyy")}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {survey.surveyed_assets || 0}/{survey.total_assets || 0} doors
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={surveyStatusBadge(survey.status)}
                              className={surveyStatusBadgeClassName(survey.status)}
                            >
                              {statusLabel(survey.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {renderSurveyActions(survey)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Surveys;
