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
  Building2,
  Package,
  ClipboardCheck,
  AlertTriangle,
  Users,
  Wrench,
  CheckCircle2,
} from "lucide-react";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { WeeklyHoursCard } from "@/components/dashboard/WeeklyHoursCard";
import { ComplianceChart } from "@/components/dashboard/ComplianceChart";
import { SurveyStatusChart } from "@/components/dashboard/SurveyStatusChart";
import { RecentSurveysTable } from "@/components/dashboard/RecentSurveysTable";
import { WorkOrdersTable } from "@/components/dashboard/WorkOrdersTable";
import { DefectsSeverityCard } from "@/components/dashboard/DefectsSeverityCard";
import {
  useDashboardStats,
  useRecentSurveys,
  useMySurveys,
  useMyWorkOrders,
  useAllWorkOrders,
} from "@/hooks/useDashboardStats";
import { Skeleton } from "@/components/ui/skeleton";

const Dashboard = () => {
  const {
    roles,
    profile,
    user,
    isAdmin,
    isManagement,
    isSurveyor,
    isComplianceOfficer,
    isOperations,
  } = useAuth();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: recentSurveys, isLoading: surveysLoading } = useRecentSurveys();
  const { data: mySurveys, isLoading: mySurveysLoading } = useMySurveys(
    user?.id,
  );
  const { data: myWorkOrders, isLoading: myWorkOrdersLoading } =
    useMyWorkOrders(user?.id);
  const { data: allWorkOrders, isLoading: allWorkOrdersLoading } =
    useAllWorkOrders();

  if (roles.length === 0) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Role Assigned</h2>
          <p className="text-muted-foreground max-w-md">
            Your account has been created but you don't have a role yet. Please
            contact an administrator to assign your role.
          </p>
        </div>
      </AppLayout>
    );
  }

  const showAdminManagement = isAdmin || isManagement;
  const hasData = stats && (stats.totalCustomers > 0 || stats.totalAssets > 0);

  const totalAssets = stats?.totalAssets || 0;
  const compliantAssets = stats?.complianceBreakdown?.compliant || 0;
  const complianceRate =
    totalAssets > 0 ? Math.round((compliantAssets / totalAssets) * 100) : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {profile?.full_name || "User"}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statsLoading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-4" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16 mb-1" />
                    <Skeleton className="h-3 w-20" />
                  </CardContent>
                </Card>
              ))}
            </>
          ) : (
            <>
              {showAdminManagement && (
                <StatsCard
                  title="Total Customers"
                  value={stats?.totalCustomers || 0}
                  description="Active accounts"
                  icon={Users}
                />
              )}
              <StatsCard
                title="Total Buildings"
                value={stats?.totalBuildings || 0}
                description="Registered buildings"
                icon={Building2}
              />
              <StatsCard
                title="Total Assets"
                value={stats?.totalAssets || 0}
                description={`${complianceRate}% compliance rate`}
                icon={Package}
              />
              <StatsCard
                title="Pending Surveys"
                value={
                  (stats?.surveyStats?.draft || 0) +
                  (stats?.surveyStats?.in_progress || 0)
                }
                description="Draft & in progress"
                icon={ClipboardCheck}
              />
              <StatsCard
                title="Non-Compliant"
                value={stats?.complianceBreakdown?.non_compliant || 0}
                description="Assets requiring action"
                icon={AlertTriangle}
                iconClassName="text-destructive"
              />
              {user && <WeeklyHoursCard userId={user.id} />}
              {showAdminManagement && (
                <StatsCard
                  title="Open Work Orders"
                  value={stats?.openWorkOrders || 0}
                  description={`of ${stats?.totalWorkOrders || 0} total`}
                  icon={Wrench}
                />
              )}
              {showAdminManagement && (
                <StatsCard
                  title="Surveys Submitted"
                  value={stats?.surveyStats?.submitted || 0}
                  description="Awaiting review"
                  icon={CheckCircle2}
                />
              )}
            </>
          )}
        </div>

        {showAdminManagement && hasData && (
          <div className="grid gap-4 md:grid-cols-2">
            <ComplianceChart
              data={
                stats?.complianceBreakdown || {
                  compliant: 0,
                  non_compliant: 0,
                  requires_inspection: 0,
                  not_inspected: 0,
                  work_in_progress: 0,
                }
              }
            />
            <SurveyStatusChart
              data={
                stats?.surveyStats || {
                  draft: 0,
                  in_progress: 0,
                  completed: 0,
                  submitted: 0,
                }
              }
            />
          </div>
        )}

        {isComplianceOfficer && hasData && (
          <div className="grid gap-4 md:grid-cols-2">
            <DefectsSeverityCard
              data={
                stats?.defectsBySeverity || { critical: 0, major: 0, minor: 0 }
              }
            />
            <Card>
              <CardHeader>
                <CardTitle>Pending Reviews</CardTitle>
                <CardDescription>
                  Surveys awaiting compliance review
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-primary">
                  {stats?.surveyStats?.submitted || 0}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  surveys submitted for review
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {isSurveyor && (
          <RecentSurveysTable
            surveys={mySurveys || []}
            isLoading={mySurveysLoading}
            title="My Active Surveys"
            description="Your assigned surveys in progress"
            showViewAll={true}
          />
        )}

        {isOperations && (
          <WorkOrdersTable
            workOrders={myWorkOrders || []}
            isLoading={myWorkOrdersLoading}
            title="My Work Orders"
            description="Work orders assigned to you"
          />
        )}

        {showAdminManagement && (
          <div className="grid gap-4 md:grid-cols-2">
            <RecentSurveysTable
              surveys={recentSurveys || []}
              isLoading={surveysLoading}
              title="Recent Surveys"
              description="Latest building surveys"
            />
            <WorkOrdersTable
              workOrders={allWorkOrders || []}
              isLoading={allWorkOrdersLoading}
              title="Open Work Orders"
              description="Work requiring attention"
            />
          </div>
        )}

        {!hasData && !statsLoading && (
          <Card>
            <CardHeader>
              <CardTitle>Getting Started</CardTitle>
              <CardDescription>
                Set up your fire safety compliance system
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>1. Add customers to your system</p>
              <p>2. Create buildings and floors for each customer</p>
              <p>3. Register assets and upload floor plans</p>
              <p>4. Conduct surveys and track compliance</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
};

export default Dashboard;
