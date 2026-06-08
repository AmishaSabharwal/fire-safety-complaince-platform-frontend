import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ClipboardCheck,
  AlertTriangle,
  Users,
  Wrench,
  Bug,
  ChevronRight,
  Building,
  Calendar as CalendarIcon,
  Receipt,
  Clock,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { SurveyStatusChart } from "@/components/dashboard/SurveyStatusChart";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomerChart } from "@/components/dashboard/CustomerChart";
import { InspectionChart } from "@/components/dashboard/InspectionChart";
import { JobCompletionChart } from "@/components/dashboard/JobCompletionChart";
import { useEffect, useState } from "react";
import { DefectDetectionChart } from "@/components/dashboard/DefectDetectionChart";
import { ComplianceChart } from "@/components/dashboard/ComplianceChart";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import {
  SurveyProgressCard,
  DefectDetectionCard,
  OverdueKPICard,
} from "@/components/dashboard/ComplianceOfficerWidgets";
import {
  getCustomer,
  getDefectKPIs,
  getInspectionCoverage,
  getMemberCalendar,
  getSurveyorCalendar,
  getTeamCalendar,
  getWorkOrderKPI,
  getOverdueKPIs,
} from "@/services/dashboard";
import { Calendar } from "@/components/dashboard/Calendar";

import {
  useDashboardStats,
  useMySurveys,
  useFinanceKPIs,
  useAssetComplianceKPIs,
} from "@/hooks/useDashboardStats";
import { getSurveyProductivity } from "@/services/dashboard";
import { FinanceCharts } from "@/components/dashboard/FinanceCharts";

// ─── Premium My Active Surveys Card Component ──────────────────────────────────
const MyActiveSurveysCard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: surveys, isLoading } = useMySurveys(user?.id);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2">
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Active Assignments
            </h3>
            <p className="text-xs text-muted-foreground">
              Loading your current worklist...
            </p>
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 border border-border/40 rounded-xl"
            >
              <div className="space-y-2 w-full">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const activeSurveys = (surveys || [])
    .filter((s) => s.status === "draft" || s.status === "in_progress")
    .slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-border/40">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-foreground">
            Active Assignments
          </h3>
          <p className="text-xs text-muted-foreground">
            Your current draft or in-progress inspections
          </p>
        </div>
        <span
          className="text-xs font-medium text-primary hover:underline cursor-pointer"
          onClick={() => navigate("/surveys")}
        >
          View all
        </span>
      </div>

      {activeSurveys.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <ClipboardCheck className="h-8 w-8 text-muted-foreground/50 mb-2" />
          <p className="text-sm font-medium text-muted-foreground">
            No active surveys
          </p>
          <p className="text-xs text-muted-foreground max-w-xs mt-1">
            You are all caught up on your scheduled surveys.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeSurveys.map((survey) => (
            <div
              key={survey.id}
              onClick={() => navigate(`/building-survey/${survey.id}`)}
              className="flex items-center justify-between p-3 border border-border/40 rounded-xl bg-background/50 hover:bg-accent/40 hover:scale-[1.01] transition-all duration-300 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/5 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <Building className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground leading-none group-hover:text-primary transition-colors">
                    {survey.building_name}
                  </h4>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {survey.customer_name}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-semibold border ${
                      survey.status === "draft"
                        ? "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-500"
                        : survey.status === "in_progress"
                          ? "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-500"
                          : survey.status === "completed"
                            ? "bg-green-500/10 text-green-600 border-green-500/20 dark:text-green-500"
                            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-500"
                    }`}
                  >
                    {survey.status === "draft"
                      ? "Draft"
                      : survey.status === "in_progress"
                        ? "In Progress"
                        : survey.status === "completed"
                          ? "Completed"
                          : "Submitted"}
                  </span>
                  <p className="text-[10px] text-muted-foreground mt-1 flex items-center justify-end gap-1">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    {new Date(survey.survey_date).toLocaleDateString(
                      undefined,
                      {
                        month: "short",
                        day: "numeric",
                      },
                    )}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/75 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Job Completion Card ──────────────────────────────────────────────────────
const JobCompletionCard = () => {
  const [jobKPI, setJobKPI] = useState({
    draft: 0,
    pending: 0,
    in_progress: 0,
    completed: 0,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getWorkOrderKPI();

        setJobKPI({
          draft: res?.draft_jobs || 0,
          pending: res?.pending_jobs || 0,
          in_progress: res?.in_progress_jobs || 0,
          completed: res?.completed_jobs || 0,
        });
      } catch (err) {
        console.error("Work Order KPI error:", err);
      }
    };

    load();
  }, []);

  return (
    <>
      <JobCompletionChart data={jobKPI} />
    </>
  );
};

// ─── Customer Registration Rate Card ─────────────────────────────────────────
// ─── Customer Registration Rate Card ─────────────────────────────────────────
const CustomerRegistrationCard = () => {
  const [chartData, setChartData] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getCustomer();

        setChartData({
          labels: ["Week 4", "Week 3", "Week 2", "Current Week"],
          customerWeekly: [
            res.customer_registration_rate.week_4,
            res.customer_registration_rate.week_3,
            res.customer_registration_rate.week_2,
            res.customer_registration_rate.week_1,
          ],
          assetWeekly: [
            res.asset_registration_rate.week_4,
            res.asset_registration_rate.week_3,
            res.asset_registration_rate.week_2,
            res.asset_registration_rate.week_1,
          ],
        });
      } catch (err) {
        console.error(err);
      }
    };

    load();
  }, []);

  return <CustomerChart data={chartData} />;
};

type ViewType = "surveyor" | "team" | "member";

const UnifiedCalendarCard = () => {
  const { isComplianceOfficer, isSurveyor, isAdmin, isManagement } = useAuth();

  let allowedTypes: ViewType[] = ["surveyor", "team", "member"];
  if (isComplianceOfficer) {
    allowedTypes = ["member"];
  } else if (isSurveyor && !isAdmin && !isManagement) {
    allowedTypes = ["surveyor"];
  }

  const [view, setView] = useState<ViewType>(
    isComplianceOfficer ? "member" : "surveyor",
  );
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async (type: ViewType) => {
    try {
      setLoading(true);

      let res;

      if (type === "team") res = await getTeamCalendar();
      else if (type === "member") res = await getMemberCalendar();
      else res = await getSurveyorCalendar();

      const formatted =
        res.calendar?.map((item: any, i: number) => ({
          id: item.id || item.survey_id || i,
          title: item.title || item.building_name || "Task",
          description: item.assigned_to || item.surveyor_name || "",
          date: item.date || item.survey_date,
          status: item.status,
          url:
            item.type === "work_order"
              ? `/work-orders/jobs/${item.id}/details`
              : item.status === "submitted"
                ? `/building-survey/${item.survey_id || item.id}/report`
                : `/building-survey/${item.survey_id || item.id}`,
        })) || [];

      setEvents(formatted);
    } catch (err) {
      console.error("Calendar error:", err);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(view);
  }, [view]);

  return (
    <>
      <Calendar
        events={events}
        onViewChange={setView}
        allowedTypes={allowedTypes}
      />
    </>
  );
};

// ─── Main Dashboard Component ───────────────────────────────────────────────────
const Dashboard = () => {
  const { roles, profile, isAdmin, isManagement, isSurveyor, isFinance } =
    useAuth();

  const { data: statsData, isLoading: statsLoading } = useDashboardStats();
  const { data: financeKPIs, isLoading: financeLoading } =
    useFinanceKPIs(isFinance);

  const [surveyProductivity, setSurveyProductivity] = useState(0);
  const [surveyorStats, setSurveyorStats] = useState({
    total: 0,
    draft: 0,
    in_progress: 0,
    completed: 0,
    submitted: 0,
  });
  const [surveyorStatsLoading, setSurveyorStatsLoading] = useState(false);

  useEffect(() => {
    if (isAdmin || isManagement) {
      getSurveyProductivity()
        .then((res) => {
          setSurveyProductivity(res.average_floors_per_inspector_per_day || 0);
        })
        .catch(console.error);
    }
  }, [isAdmin, isManagement]);

  useEffect(() => {
    if (isSurveyor) {
      setSurveyorStatsLoading(true);
      getInspectionCoverage()
        .then((res) => {
          setSurveyorStats({
            total: res.total || 0,
            draft: res.breakdown?.draft || 0,
            in_progress: res.breakdown?.in_progress || 0,
            completed: res.breakdown?.completed || 0,
            submitted: res.breakdown?.submitted || 0,
          });
        })
        .catch(console.error)
        .finally(() => setSurveyorStatsLoading(false));
    }
  }, [isSurveyor]);

  if (roles.length === 0) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
          <AlertTriangle className="h-12 w-12 text-muted-foreground/80 mb-4 animate-pulse" />
          <h2 className="text-xl font-bold tracking-tight mb-2">
            No Role Assigned
          </h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            Your account has been created but you don't have a role yet. Please
            contact an administrator to assign your role.
          </p>
        </div>
      </AppLayout>
    );
  }

  const showAdminManagement = isAdmin || isManagement;
  const hasData =
    statsData && (statsData.totalCustomers > 0 || statsData.totalAssets > 0);

  return (
    <AppLayout>
      <div className="space-y-8 max-w-[1600px] mx-auto p-1">
        {/* ── High-End Profile Welcome Header ── */}
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between border-b border-border/40 pb-5">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Welcome back,{" "}
              <span className="font-semibold text-foreground">
                {profile?.full_name || "User"}
              </span>
            </p>
          </div>
        </div>

        {/* ── Unified Statistics Card Row ── */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statsLoading ||
          (isSurveyor && surveyorStatsLoading) ||
          (isFinance && financeLoading) ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="border-border/50 shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-7 w-16 mb-2" />
                    <Skeleton className="h-3 w-28" />
                  </CardContent>
                </Card>
              ))}
            </>
          ) : isSurveyor ? (
            <>
              <StatsCard
                title="Assigned Surveys"
                value={surveyorStats.total}
                description="Total inspection visits assigned to you"
                icon={ClipboardCheck}
              />
              <StatsCard
                title="Draft Surveys"
                value={surveyorStats.draft}
                description="Inspections requiring attention and submission"
                icon={AlertTriangle}
                iconClassName="text-amber-500"
              />
              <StatsCard
                title="In Progress"
                value={surveyorStats.in_progress}
                description="Surveys currently active on field"
                icon={Wrench}
                iconClassName="text-blue-500"
              />
              <StatsCard
                title="Submitted / Completed"
                value={surveyorStats.submitted + surveyorStats.completed}
                description="Successfully finished reports"
                icon={ClipboardCheck}
                iconClassName="text-green-500"
              />
            </>
          ) : isFinance ? (
            <>
              <StatsCard
                title="Realized Revenue"
                value={`£${(financeKPIs?.quotations.accepted_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                description={`${financeKPIs?.quotations.accepted_count || 0} accepted quotations`}
                icon={Receipt}
                iconClassName="text-green-500"
              />
              <StatsCard
                title="Pipeline Revenue"
                value={`£${(financeKPIs?.quotations.pending_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                description={`${financeKPIs?.quotations.sent_count || 0} pending sent/drafts`}
                icon={Sparkles}
                iconClassName="text-blue-500"
              />
              <StatsCard
                title="Average Quotation"
                value={`£${(financeKPIs?.quotations.avg_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                description="Across all generated quotations"
                icon={TrendingUp}
                iconClassName="text-amber-500"
              />
              <StatsCard
                title="Surveys Awaiting Quote"
                value={financeKPIs?.surveys_awaiting_quote || 0}
                description="Completed surveys awaiting quotes"
                icon={ClipboardCheck}
                iconClassName="text-destructive"
              />
            </>
          ) : (
            <>
              {showAdminManagement && (
                <StatsCard
                  title="Total Customers"
                  value={statsData?.totalCustomers || 0}
                  description="Active client business accounts"
                  icon={Users}
                />
              )}
              <StatsCard
                title="Non-Compliant"
                value={statsData?.nonCompliantAssets || 0}
                description="Infrastructure items requiring remediation"
                icon={AlertTriangle}
                iconClassName="text-destructive"
              />
              {showAdminManagement && (
                <StatsCard
                  title="Open Work Orders"
                  value={statsData?.openWorkOrders || 0}
                  description={`Active out of ${statsData?.totalWorkOrders || 0} total updates`}
                  icon={Wrench}
                />
              )}
              {showAdminManagement && (
                <StatsCard
                  title="Survey Productivity"
                  value={surveyProductivity || 0}
                  description="Floors completed per inspector / day"
                  icon={ClipboardCheck}
                />
              )}
            </>
          )}
        </div>

        {/* ── Section 1: Customer Platform Expansion & Operational Onboarding ── */}
        {showAdminManagement && (
          <div className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-2">
                <SectionHeader
                  icon={Users}
                  title="Customers Onboard"
                  subtitle="Growth tracking metrics for platform activations over time"
                />
                <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                  <CustomerRegistrationCard />
                </div>
              </div>

              <div className="space-y-2">
                <SectionHeader
                  icon={AlertTriangle}
                  title="Overdue Items & Risks"
                  subtitle="Critical exceptions requiring real-time review"
                />
                <OverdueKPICard />
              </div>
            </div>
          </div>
        )}

        {/* ── Section 2: Core Inspection Run-Times ── */}
        {(showAdminManagement || isSurveyor) && hasData && (
          <div className="space-y-3">
            <SectionHeader
              icon={ClipboardCheck}
              title="Survey & Inspection"
              subtitle="Productivity indicators, coverage thresholds, and surveyor scheduling workflows"
            />
            <div className="grid gap-6 md:grid-cols-2">
              <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                {isSurveyor ? <MyActiveSurveysCard /> : <InspectionChart />}
              </div>
              <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                <SurveyProgressCard />
              </div>
            </div>
          </div>
        )}

        {/* ── Section 4 & 5: Defect Diagnostics & Pipeline Execution ── */}
        {showAdminManagement && (
          <div className="space-y-3">
            <SectionHeader
              icon={Bug}
              title="Operational System Diagnostics"
              subtitle="Defect accurate spotting arrays and work execution completion trajectories"
            />
            <div className="grid gap-6 md:grid-cols-2">
              <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 mb-2">
                  Defect Tracking Array
                </div>
                <DefectDetectionCard />
              </div>
              <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 mb-2">
                  Work Order Analytics Execution
                </div>
                <JobCompletionCard />
              </div>
            </div>
          </div>
        )}

        {/* ── Finance Role Section: Financial Insights ── */}
        {isFinance && (
          <div className="space-y-4">
            <SectionHeader
              icon={Receipt}
              title="Financial Insights"
              subtitle="Overview of quotation pipeline status and historical monthly revenue streams"
            />
            <FinanceCharts data={financeKPIs} isLoading={financeLoading} />
          </div>
        )}

        {/* ── Fallback Setup Guide (Empty state condition) ── */}
        {!hasData && !statsLoading && !isFinance && (
          <Card className="border border-dashed border-muted-foreground/40 bg-secondary/5 shadow-inner rounded-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold">
                Getting Started Baseline Setup
              </CardTitle>
              <CardDescription>
                Follow these critical milestones to clear empty pipelines and
                populate metric layers
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-xs sm:text-sm text-muted-foreground sm:grid-cols-2 md:grid-cols-4 pt-0">
              <div className="p-3 rounded-xl bg-background border border-border/40">
                1. Onboard core business platform customers
              </div>
              <div className="p-3 rounded-xl bg-background border border-border/40">
                2. Configure structural building levels & floor charts
              </div>
              <div className="p-3 rounded-xl bg-background border border-border/40">
                3. Register field tracking assets and map blueprints
              </div>
              <div className="p-3 rounded-xl bg-background border border-border/40">
                4. Run initial building audits to monitor health metrics
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── Section 6: Surveyor Schedule Platform Calendar ── */}
        {!isFinance && (
          <div className="space-y-3">
            <SectionHeader
              icon={ClipboardCheck}
              title="Surveyor Schedule"
              subtitle="Assigned on-field surveys and upcoming property code inspections"
            />
            <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
              <UnifiedCalendarCard />
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Dashboard;
