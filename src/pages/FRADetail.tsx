import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  getFRA,
  deleteFRA,
  downloadFRAProjectSummaryPdf,
} from "@/services/fra";
import { listQuotations } from "@/services/quotations";
import { listWorkOrders } from "@/services/workOrders";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Loader2,
  FileText,
  Target,
  Calendar,
  User,
  MapPin,
  CheckCircle2,
  Activity,
  Clock,
  FileBadge,
  Banknote,
  Wrench,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { FRABuildingDetailsTab } from "@/components/fra/FRABuildingDetailsTab";
import { ProjectSummaryReport } from "@/components/fra/reports/ProjectSummaryReport";
import { FRASurveyReportTab } from "@/components/fra/reports/FRASurveyReportTab";
import { FRAQuotationTab } from "@/components/fra/reports/FRAQuotationTab";
import { FRAWorkOrderTab } from "@/components/fra/reports/FRAWorkOrderTab";
import { useAuth } from "@/hooks/useAuth";

const FRADetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const { canCreate, canEdit } = useAuth();

  const { data: fra, isLoading } = useQuery({
    queryKey: ["fra", id],
    queryFn: () => getFRA(id!),
    enabled: !!id,
    staleTime: 30000,
    refetchOnWindowFocus: true, // Reduced from 5000 to 1500 to provide near-instant updates after submission
  });

  // building_survey_id and building_survey_status are now returned directly
  // by the FRA detail API — no need to query all surveys for the building.
  const buildingSurveyId: string | null =
    (fra as any)?.building_survey_id ?? null;
  const buildingSurveyStatus: string | null =
    (fra as any)?.building_survey_status ?? null;

  // We will define showSurveyReport after data fetching

  const { data: quotationsData, isLoading: quotesLoading } = useQuery({
    queryKey: ["fra-quotations", buildingSurveyId],
    queryFn: () => listQuotations({ building_survey: buildingSurveyId }),
    enabled: !!buildingSurveyId,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  const { data: workOrdersData, isLoading: woLoading } = useQuery({
    queryKey: ["fra-workorders", fra?.building],
    queryFn: () => listWorkOrders({ building: fra?.building }),
    enabled: !!fra?.building,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  const relatedQuotations = quotationsData || [];
  const relatedQuotationIds = relatedQuotations.map((q: any) => q.id);
  const relatedWorkOrders =
    workOrdersData?.filter((wo: any) =>
      relatedQuotationIds.includes(wo.quotation),
    ) || [];

  // OPTIMAL FIX: Survey Report tab is shown if status is 'submitted'
  // OR if child data (Quotations/Work Orders) already exists.
  // This removes the "lag" where reports are hidden even when they are ready.
  const showSurveyReport =
    !!buildingSurveyId &&
    (buildingSurveyStatus === "submitted" ||
      relatedQuotations.length > 0 ||
      relatedWorkOrders.length > 0);

  const timelineLoading = isLoading || quotesLoading || woLoading;

  // ── download state for Project Summary tab
  const [summaryDownloading, setSummaryDownloading] = useState(false);
  const handleDownloadSummary = async () => {
    setSummaryDownloading(true);
    try {
      await downloadFRAProjectSummaryPdf(fra?.id, fra?.job_number);
    } catch {
      toast({
        title: "Download failed",
        description: "Could not generate PDF.",
        variant: "destructive",
      });
    } finally {
      setSummaryDownloading(false);
    }
  };

  const timelineEvents: any[] = [];

  if (fra) {
    // 1. Project Initiated
    timelineEvents.push({
      id: `fra-${fra.id}`,
      title: "Project Initiated",
      description: "Fire Risk Assessment project created.",
      date: fra.created_at,
      icon: Target,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      ringColor: "ring-blue-500/20",
    });
  }

  if (buildingSurveyId) {
    // 2. Assigned To Surveyor (created survey)
    timelineEvents.push({
      id: `survey-created-${buildingSurveyId}`,
      title: "Assigned To Surveyor",
      description: `Survey assigned to ${(fra as any)?.surveyor_name || "Unassigned"}.`,
      date: fra.created_at,
      icon: User,
      color: "text-indigo-500",
      bgColor: "bg-indigo-500/10",
      ringColor: "ring-indigo-500/20",
    });

    // 3. Survey in-progress
    if (
      ["in_progress", "completed", "submitted"].includes(buildingSurveyStatus!)
    ) {
      timelineEvents.push({
        id: `survey-inprogress-${buildingSurveyId}`,
        title: "Survey in-progress",
        description: "Surveyor has started the inspection.",
        date: fra.updated_at,
        icon: Activity,
        color: "text-blue-400",
        bgColor: "bg-blue-400/10",
        ringColor: "ring-blue-400/20",
      });
    }

    // 4. Survey completed
    if (["completed", "submitted"].includes(buildingSurveyStatus!)) {
      timelineEvents.push({
        id: `survey-completed-${buildingSurveyId}`,
        title: "Survey completed",
        description: "Surveyor has finished all inspections.",
        date: fra.updated_at,
        icon: CheckCircle2,
        color: "text-emerald-500",
        bgColor: "bg-emerald-500/10",
        ringColor: "ring-emerald-500/20",
      });
    }

    // 5. Surveyed -------- Report generated
    if (buildingSurveyStatus === "submitted") {
      timelineEvents.push({
        id: `survey-report-${buildingSurveyId}`,
        title: "Surveyed — Report generated",
        description: "Survey report has been successfully generated.",
        date: fra.updated_at,
        icon: FileText,
        color: "text-purple-500",
        bgColor: "bg-purple-500/10",
        ringColor: "ring-purple-500/20",
      });
    }
  }

  relatedQuotations.forEach((q: any) => {
    // 6. Quotations generated
    timelineEvents.push({
      id: `quote-created-${q.id}`,
      title: "Quotations generated",
      description: `Quotation ${q.quotation_number} created.`,
      date: q.created_at,
      icon: Banknote,
      color: "text-yellow-600",
      bgColor: "bg-yellow-500/10",
      ringColor: "ring-yellow-500/20",
    });

    // 7. Awaiting for approval
    if (["sent", "accepted", "rejected"].includes(q.status)) {
      timelineEvents.push({
        id: `quote-sent-${q.id}`,
        title: "Awaiting for approval",
        description: "Quotation sent to customer for approval.",
        date: q.sent_at || q.updated_at,
        icon: Clock,
        color: "text-orange-500",
        bgColor: "bg-orange-500/10",
        ringColor: "ring-orange-500/20",
      });
    }

    // 8. Quotation approved / rejected
    if (q.status === "accepted") {
      timelineEvents.push({
        id: `quote-accepted-${q.id}`,
        title: "Quotation approved",
        description: "Customer has approved the quotation.",
        date: q.accepted_at || q.updated_at,
        icon: CheckCircle2,
        color: "text-green-600",
        bgColor: "bg-green-500/10",
        ringColor: "ring-green-500/20",
      });
    } else if (q.status === "rejected") {
      timelineEvents.push({
        id: `quote-rejected-${q.id}`,
        title: "Quotation rejected",
        description: "Customer has rejected the quotation.",
        date: q.updated_at,
        icon: Target,
        color: "text-red-500",
        bgColor: "bg-red-500/10",
        ringColor: "ring-red-500/20",
      });
    }
  });

  relatedWorkOrders.forEach((wo: any) => {
    // 9. Approved ------- Created work order
    timelineEvents.push({
      id: `wo-created-${wo.id}`,
      title: "Approved — Created work order",
      description: `Work order ${wo.work_order_number} created.`,
      date: wo.created_at,
      icon: Wrench,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
      ringColor: "ring-orange-500/20",
    });

    // 10. Task generated
    timelineEvents.push({
      id: `wo-task-${wo.id}`,
      title: "Task generated",
      description: "Remediation tasks populated.",
      date: wo.created_at,
      icon: Target,
      color: "text-indigo-500",
      bgColor: "bg-indigo-500/10",
      ringColor: "ring-indigo-500/20",
    });

    // 11. Assign team/members
    if (wo.assigned_to || wo.team) {
      timelineEvents.push({
        id: `wo-assign-${wo.id}`,
        title: "Assign team/members",
        description: "Team or members assigned to work order.",
        date: wo.created_at,
        icon: User,
        color: "text-blue-500",
        bgColor: "bg-blue-500/10",
        ringColor: "ring-blue-500/20",
      });
    }

    // 12. Work order started -------- work order in progress
    if (["in_progress", "completed", "verified"].includes(wo.status)) {
      timelineEvents.push({
        id: `wo-inprogress-${wo.id}`,
        title: "Work order started — work order in progress",
        description: "Work has commenced on site.",
        date: wo.start_date || wo.updated_at,
        icon: Activity,
        color: "text-yellow-600",
        bgColor: "bg-yellow-500/10",
        ringColor: "ring-yellow-500/20",
      });
    }

    // 15. Work order completed
    if (["completed", "verified"].includes(wo.status)) {
      timelineEvents.push({
        id: `wo-completed-${wo.id}`,
        title: "Work order completed",
        description: "All remediation work finished.",
        date: wo.completed_at || wo.updated_at,
        icon: CheckCircle2,
        color: "text-emerald-500",
        bgColor: "bg-emerald-500/10",
        ringColor: "ring-emerald-500/20",
      });
    }

    // 16. Work order verified
    if (wo.status === "verified") {
      timelineEvents.push({
        id: `wo-verified-${wo.id}`,
        title: "Work order verified",
        description: "All remediation work verified by compliance.",
        date: wo.verified_at || wo.updated_at,
        icon: CheckCircle2,
        color: "text-blue-600",
        bgColor: "bg-blue-500/10",
        ringColor: "ring-blue-500/20",
      });
    }
  });

  timelineEvents.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteFRA(id);
      toast({ title: "FRA deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["fras"] });
      navigate("/fra");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!fra) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Assessment not found</p>
          <Button variant="link" onClick={() => navigate("/fra")}>
            Back to assessments
          </Button>
        </div>
      </AppLayout>
    );
  }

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

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/fra")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{fra.job_number}</h1>
                <Badge
                  variant={getStatusVariant(fra.status)}
                  className="capitalize"
                >
                  {fra.status.replace("_", " ")}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground mt-1">
                <p>
                  {fra.customer_name} • {fra.building_name}
                </p>
                {fra.surveyor_name && (
                  <>
                    <span className="mx-1">•</span>
                    <div className="flex items-center gap-1 bg-primary/5 text-primary px-2 py-0.5 rounded text-xs font-medium border border-primary/20">
                      <User className="h-3 w-3" />
                      {fra.surveyor_name}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canCreate("surveys") && !showSurveyReport && buildingSurveyId && (
              <Button
                className="bg-zinc-900 text-white hover:bg-zinc-800 border-0"
                onClick={() => navigate(`/building-survey/${buildingSurveyId}`)}
              >
                Start Survey
              </Button>
            )}
            {!fra.surveyor && (
              <Button
                variant="outline"
                onClick={() => navigate(`/fra/${id}/edit?step=4`)}
              >
                <User className="mr-2 h-4 w-4" />
                Assign Surveyor
              </Button>
            )}
            {canEdit("projects") && (
              <Button
                variant="outline"
                onClick={() => navigate(`/fra/${id}/edit`)}
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            )}
            {canEdit("projects") && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Assessment</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete this FRA and all surveyor
                      assignments. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={deleting}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deleting ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* General Info Card */}
          <Card className="shadow-sm border-muted/60 overflow-hidden flex flex-col">
            <CardHeader className="pb-3 border-b border-border/40 bg-muted/5 py-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-muted rounded-md border border-border/50 shadow-sm text-foreground/70">
                  <FileText className="h-3.5 w-3.5" />
                </div>
                <CardTitle className="text-sm font-semibold">
                  General Info
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-5 flex-1 space-y-4 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                  Type
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {fra.fra_type.replace(/_/g, " ")}
                </span>
              </div>
              {fra.description && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                    Description
                  </span>
                  <span className="text-sm text-muted-foreground leading-snug block">
                    {fra.description}
                  </span>
                </div>
              )}
              {fra.action_required && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                    Action Required
                  </span>
                  <span className="text-sm text-muted-foreground leading-snug block">
                    {fra.action_required}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timeline & Location Card */}
          <Card className="shadow-sm border-muted/60 overflow-hidden flex flex-col">
            <CardHeader className="pb-3 border-b border-border/40 bg-muted/5 py-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-muted rounded-md border border-border/50 shadow-sm text-foreground/70">
                  <MapPin className="h-3.5 w-3.5" />
                </div>
                <CardTitle className="text-sm font-semibold">
                  Timeline & Location
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-5 flex-1 flex flex-col justify-center space-y-3.5 text-sm">
              <div className="flex items-center gap-3 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span className="text-foreground font-medium">
                  {fra.building_details?.address ||
                    fra.site_address ||
                    fra.building_name}
                </span>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>
                  Due:{" "}
                  <span className="text-foreground font-medium">
                    {fra.due_date
                      ? new Date(fra.due_date).toLocaleDateString()
                      : "Not set"}
                  </span>
                </span>
              </div>
              {fra.survey_date && (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    Survey:{" "}
                    <span className="text-foreground font-medium">
                      {new Date(fra.survey_date).toLocaleDateString()}
                    </span>
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Overall Progress Card */}
          <Card className="shadow-sm border-muted/60 overflow-hidden flex flex-col">
            <CardHeader className="pb-3 border-b border-border/40 bg-muted/5 py-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-muted rounded-md border border-border/50 shadow-sm text-foreground/70">
                  <Activity className="h-3.5 w-3.5" />
                </div>
                <CardTitle className="text-sm font-semibold">
                  Overall Progress
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-5 flex-1 flex flex-col justify-center space-y-4">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold tracking-tight text-foreground">
                  {fra.progress_percentage}%
                </span>
                <span className="text-xs font-medium text-muted-foreground bg-muted/50 px-2 py-1 rounded-md">
                  {
                    fra.assets_scope?.filter(
                      (a: any) => a.status === "completed",
                    ).length
                  }{" "}
                  of {fra.assets_scope?.length} assets
                </span>
              </div>
              <Progress value={fra.progress_percentage} className="h-2.5" />
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="scope">
          <TabsList className="justify-start">
            <TabsTrigger value="scope">
              <FileText className="mr-2 h-4 w-4" />
              Building details
            </TabsTrigger>
            <TabsTrigger value="details">
              <Clock className="mr-2 h-4 w-4" />
              Timeline Detail
            </TabsTrigger>
            <TabsTrigger value="project-summary">
              <FileText className="mr-2 h-4 w-4" />
              Project Summary
            </TabsTrigger>
            <TabsTrigger value="survey-report">
              <FileBadge className="mr-2 h-4 w-4" />
              Survey Report
            </TabsTrigger>
            <TabsTrigger value="quotation">
              <Banknote className="mr-2 h-4 w-4" />
              Quotation
            </TabsTrigger>
            <TabsTrigger value="work-order">
              <Wrench className="mr-2 h-4 w-4" />
              Work Order
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scope" className="mt-4">
            <FRABuildingDetailsTab fra={fra} />
          </TabsContent>

          <TabsContent value="details" className="mt-4">
            <Card className="h-full">
              <CardHeader className="border-b pb-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Project Lifecycle</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {timelineLoading ? (
                  <div className="flex justify-center p-4">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : timelineEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center">
                    No lifecycle events found.
                  </p>
                ) : (
                  <div className="space-y-8 border-l-2 border-muted/60 pl-6 ml-2 mt-2">
                    {timelineEvents.map((event) => {
                      const Icon = event.icon;
                      return (
                        <div key={event.id} className="relative">
                          <span
                            className={`absolute -left-[35px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-background ring-4 ${event.ringColor} ${event.color}`}
                          >
                            <Icon className="h-3 w-3" />
                          </span>
                          <div className="flex flex-col gap-1.5 pt-0.5">
                            <span className="text-sm font-semibold">
                              {event.title}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {event.description}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                              <Clock className="h-3 w-3" />
                              {new Date(event.date).toLocaleString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Project Summary Tab ── */}
          <TabsContent value="project-summary" className="mt-4">
            <div className="flex items-center justify-end mb-4">
              <Button
                size="sm"
                onClick={handleDownloadSummary}
                disabled={summaryDownloading}
              >
                {summaryDownloading ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4 mr-1.5" />
                )}
                Download PDF
              </Button>
            </div>
            <ProjectSummaryReport fra={fra} />
          </TabsContent>

          {/* ── Survey Report Tab ── */}
          <TabsContent value="survey-report" className="mt-4">
            {showSurveyReport && buildingSurveyId ? (
              <FRASurveyReportTab surveyId={buildingSurveyId} />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center rounded-lg border border-dashed border-muted-foreground/30 bg-muted/10">
                <FileBadge className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">
                  Survey Report Not Available
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  {!buildingSurveyId
                    ? "Assign a surveyor to this project to begin the survey."
                    : "The survey report will appear here once the surveyor submits it."}
                </p>
              </div>
            )}
          </TabsContent>

          {/* ── Quotation Tab ── */}
          <TabsContent value="quotation" className="mt-4">
            {relatedQuotations.length > 0 ? (
              <FRAQuotationTab quotationId={relatedQuotations[0].id} />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center rounded-lg border border-dashed border-muted-foreground/30 bg-muted/10">
                <Banknote className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">
                  Quotation Not Available
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  A quotation will appear here once it is generated from the
                  survey report.
                </p>
              </div>
            )}
          </TabsContent>

          {/* ── Work Order Tab ── */}
          <TabsContent value="work-order" className="mt-4">
            {relatedWorkOrders.length > 0 ? (
              <FRAWorkOrderTab workOrderId={relatedWorkOrders[0].id} />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center rounded-lg border border-dashed border-muted-foreground/30 bg-muted/10">
                <Wrench className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">
                  Work Order Not Available
                </p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  A work order will appear here once it is generated from an
                  accepted quotation.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default FRADetail;
