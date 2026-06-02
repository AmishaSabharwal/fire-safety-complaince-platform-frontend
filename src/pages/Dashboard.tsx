import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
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
} from "lucide-react";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { SurveyStatusChart } from "@/components/dashboard/SurveyStatusChart";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomerChart } from "@/components/dashboard/CustomerChart";
import { InspectionChart } from "@/components/dashboard/InspectionChart";
import { JobCompletionChart } from "@/components/dashboard/JobCompletionChart";
import { useEffect, useState } from "react";
import { DefectDetectionChart } from "@/components/dashboard/DefectDetectionChart";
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

import { useDashboardStats } from "@/hooks/useDashboardStats";
import { getSurveyProductivity } from "@/services/dashboard";

// ─── Refined Premium Section Header ───────────────────────────────────────────
const SectionHeader = ({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
}) => (
  <div className="flex items-center gap-3 border-b border-border/60 pb-3 mb-5">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/5 text-primary ring-1 ring-primary/10">
      <Icon className="h-4.5 w-4.5" />
    </div>
    <div>
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
    </div>
  </div>
);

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
  const [view, setView] = useState<ViewType>("surveyor");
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
            item.status === "submitted"
              ? `/${item.survey_id || item.id}/report`
              : `/${item.survey_id || item.id}`,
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
      <Calendar events={events} onViewChange={setView} />
    </>
  );
};

const SurveyProgressCard = () => {
  const [surveyData, setSurveyData] = useState({
    draft: 0,
    in_progress: 0,
    completed: 0,
    submitted: 0,
  });

  useEffect(() => {
    const loadSurveyCoverage = async () => {
      try {
        const res = await getInspectionCoverage();

        setSurveyData({
          draft: res.breakdown.draft || 0,
          in_progress: res.breakdown.in_progress || 0,
          completed: res.breakdown.completed || 0,
          submitted: res.breakdown.submitted || 0,
        });
      } catch (err) {
        console.error("Inspection coverage error:", err);
      }
    };

    loadSurveyCoverage();
  }, []);

  return <SurveyStatusChart data={surveyData} />;
};

const DefectDetectionCard = () => {
  const [defectData, setDefectData] = useState({
    closed: 0,
    in_progress: 0,
    pending: 0,
  });

  useEffect(() => {
    const loadDefectKPIs = async () => {
      try {
        const res = await getDefectKPIs();

        setDefectData({
          closed: res.closed_defects || 0,
          in_progress: res.defect_work_in_progress || 0,
          pending: res.pending_defects || 0,
        });
      } catch (err) {
        console.error("Defect KPI error:", err);
      }
    };

    loadDefectKPIs();
  }, []);

  return <DefectDetectionChart data={defectData} />;
};

// ─── Compact High-End SaaS Risk Matrix ────────────────────────────────────────
const OverdueKPICard = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getOverdueKPIs().then(setData).catch(console.error);
  }, []);

  if (!data) return <Skeleton className="h-[250px] w-full rounded-xl" />;

  return (
    <Card className="h-full border border-border/50 bg-card shadow-sm flex flex-col justify-between">
      <CardHeader className="pb-3 pt-5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
              System Risk Vectors
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Real-time bottleneck telemetry
            </CardDescription>
          </div>
          <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0 space-y-2.5">
        {/* Row 1: Overdue Work Orders */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Overdue Work Orders
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Requires immediate execution
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-destructive">
              {data.overdue_work_orders}
            </span>
            <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Critical
            </span>
          </div>
        </div>

        {/* Row 2: Work Orders Due This Week */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Work Orders Due This Week
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Upcoming maintenance milestones
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {data.work_orders_due_this_week}
            </span>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Warning
            </span>
          </div>
        </div>

        {/* Row 3: Assets Overdue Inspection */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Assets Overdue Inspection
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Compliance timeline breached
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-destructive">
              {data.assets_overdue_inspection}
            </span>
            <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Critical
            </span>
          </div>
        </div>

        {/* Row 4: Assets Due Next 30 Days */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Assets Due Next 30 Days
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Long-term compliance queue
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {data.assets_inspection_due_30d}
            </span>
            <span className="text-[10px] font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded uppercase tracking-wider">
              Pipeline
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// ─── Main Dashboard Component ───────────────────────────────────────────────────
const Dashboard = () => {
  const { roles, profile, isAdmin, isManagement } = useAuth();

  const { data: statsData, isLoading: statsLoading } = useDashboardStats();
  const [surveyProductivity, setSurveyProductivity] = useState(0);

  useEffect(() => {
    if (isAdmin || isManagement) {
      getSurveyProductivity()
        .then((res) => {
          setSurveyProductivity(res.average_floors_per_inspector_per_day || 0);
        })
        .catch(console.error);
    }
  }, [isAdmin, isManagement]);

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
          {statsLoading ? (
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
        {showAdminManagement && hasData && (
          <div className="space-y-3">
            <SectionHeader
              icon={ClipboardCheck}
              title="Survey & Inspection"
              subtitle="Productivity indicators, coverage thresholds, and surveyor scheduling workflows"
            />
            <div className="grid gap-6 md:grid-cols-2">
              <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                <InspectionChart />
              </div>
              <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                <SurveyProgressCard />
              </div>
            </div>
          </div>
        )}

        {/* ── Section 4 & 5: Defect Diagnostics & Pipeline Execution ── */}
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

        {/* ── Fallback Setup Guide (Empty state condition) ── */}
        {!hasData && !statsLoading && (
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
      </div>
    </AppLayout>
  );
};

export default Dashboard;
