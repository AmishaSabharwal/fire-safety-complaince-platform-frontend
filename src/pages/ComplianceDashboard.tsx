import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getComplianceDashboard } from "@/services/compliance";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  ShieldAlert,
  Clock,
  Ruler,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Building2,
  ClipboardCheck,
  Bug,
} from "lucide-react";
import { useAssetComplianceKPIs } from "@/hooks/useDashboardStats";
import { ComplianceChart } from "@/components/dashboard/ComplianceChart";
import {
  SurveyProgressCard,
  DefectDetectionCard,
  OverdueKPICard,
} from "@/components/dashboard/ComplianceOfficerWidgets";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { useAuth } from "@/hooks/useAuth";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { getOverdueKPIs, getDefectKPIs } from "@/services/dashboard";

interface BuildingCompliance {
  id: string;
  name: string;
  customer_name: string;
  totalAssets: number;
  compliant: number;
  nonCompliant: number;
  overdueCount: number;
  complianceRate: number;
}

export default function ComplianceDashboard() {
  const navigate = useNavigate();
  const { isComplianceOfficer, isAdmin, isManagement } = useAuth();
  const isAllowed = isComplianceOfficer || isAdmin || isManagement;

  const { data: assetComplianceKPIs } = useAssetComplianceKPIs(isAllowed);
  const [overdueKPIs, setOverdueKPIs] = useState<any>(null);
  const [defectKPIs, setDefectKPIs] = useState<any>(null);

  useEffect(() => {
    if (isAllowed) {
      Promise.all([getOverdueKPIs(), getDefectKPIs()])
        .then(([overdue, defect]) => {
          setOverdueKPIs(overdue);
          setDefectKPIs(defect);
        })
        .catch(console.error);
    }
  }, [isAllowed]);

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["compliance-dashboard"],
    queryFn: async () => {
      return await getComplianceDashboard();
    },
  });

  // Map API response to component format
  const buildingCompliance = useMemo((): BuildingCompliance[] => {
    if (!dashboardData?.buildings) return [];
    return dashboardData.buildings
      .map((b) => ({
        id: b.id,
        name: b.name,
        customer_name: b.customer_name,
        totalAssets: b.total_assets,
        compliant: b.compliant_assets,
        nonCompliant: b.non_compliant_assets,
        overdueCount: b.overdue_count,
        complianceRate: b.compliance_rate,
      }))
      .filter((b) => b.totalAssets > 0)
      .sort((a, b) => a.complianceRate - b.complianceRate);
  }, [dashboardData]);

  // Global stats
  const totalBuildings = buildingCompliance.length;
  const totalAssets = buildingCompliance.reduce((s, b) => s + b.totalAssets, 0);
  const totalCompliant = buildingCompliance.reduce(
    (s, b) => s + b.compliant,
    0,
  );
  const totalNonCompliant = buildingCompliance.reduce(
    (s, b) => s + b.nonCompliant,
    0,
  );
  const totalOverdue = buildingCompliance.reduce(
    (s, b) => s + b.overdueCount,
    0,
  );
  const overallRate =
    dashboardData?.overall_rate ??
    (totalAssets > 0 ? Math.round((totalCompliant / totalAssets) * 100) : 0);

  const getComplianceBadge = (rate: number) => {
    if (rate >= 90)
      return (
        <Badge className="text-xs bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
          Excellent
        </Badge>
      );
    if (rate >= 70)
      return (
        <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-0">
          Needs Attention
        </Badge>
      );
    return (
      <Badge variant="destructive" className="text-xs">
        At Risk
      </Badge>
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Compliance</h1>
          <p className="text-muted-foreground">
            Building-level compliance overview
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Global Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard
                title="Overall Compliance Rate"
                value={`${assetComplianceKPIs?.compliance_rate || 0}%`}
                description="Percentage of compliant assets system-wide"
                icon={ClipboardCheck}
                iconClassName="text-green-500"
              />
              <StatsCard
                title="Non-Compliant Assets"
                value={assetComplianceKPIs?.non_compliant || 0}
                description="Infrastructure items requiring remediation"
                icon={AlertTriangle}
                iconClassName="text-destructive"
              />
              <StatsCard
                title="Assets Overdue Inspection"
                value={overdueKPIs?.assets_overdue_inspection || 0}
                description="Assets past scheduled inspection date"
                icon={Clock}
                iconClassName="text-amber-500"
              />
              <StatsCard
                title="Open Defects"
                value={
                  (defectKPIs?.pending_defects || 0) +
                  (defectKPIs?.defect_work_in_progress || 0)
                }
                description="Unresolved defects requiring action"
                icon={Bug}
                iconClassName="text-destructive"
              />
            </div>

            {/* Compliance Officer Rich Widgets */}
            {(isComplianceOfficer || isAdmin || isManagement) && (
              <div className="space-y-6 mt-8 mb-8">
                {/* Grid 1: Compliance Breakdown & Survey Pipeline */}
                <div className="space-y-3">
                  <SectionHeader
                    icon={ClipboardCheck}
                    title="Asset Compliance & Pipeline"
                    subtitle="Overview of asset compliance status distribution and survey progress tracking"
                  />
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      {assetComplianceKPIs ? (
                        <ComplianceChart data={assetComplianceKPIs} />
                      ) : (
                        <div className="h-[300px] w-full rounded-xl bg-muted/20 animate-pulse" />
                      )}
                    </div>
                    <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                      <SurveyProgressCard />
                    </div>
                  </div>
                </div>

                {/* Grid 2: Defect Resolution & Overdue Items */}
                <div className="space-y-3">
                  <SectionHeader
                    icon={Bug}
                    title="Defects & Risk Vectors"
                    subtitle="Tracking anomaly resolution accuracy and critical exception flags"
                  />
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                      <DefectDetectionCard />
                    </div>
                    <div>
                      <OverdueKPICard />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Buildings Compliance Table */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Building Compliance
                </CardTitle>
                <CardDescription>
                  Sorted by compliance rate — buildings needing most attention
                  first
                </CardDescription>
              </CardHeader>
              <CardContent>
                {buildingCompliance.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    No buildings with assets found.
                  </p>
                ) : (
                  <div className="rounded-md border overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Building</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead className="text-center">Assets</TableHead>
                          <TableHead className="text-center">
                            Compliance
                          </TableHead>
                          <TableHead className="text-center">
                            Non-Compliant
                          </TableHead>
                          <TableHead className="text-center">Overdue</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-10"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {buildingCompliance.map((b) => (
                          <TableRow
                            key={b.id}
                            className="cursor-pointer"
                            onClick={() => navigate(`/buildings/${b.id}`)}
                          >
                            <TableCell className="font-medium">
                              {b.name}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                              {b.customer_name}
                            </TableCell>
                            <TableCell className="text-center">
                              {b.totalAssets}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center gap-2 justify-center">
                                <Progress
                                  value={b.complianceRate}
                                  className="h-2 w-16"
                                />
                                <span className="text-sm font-medium w-10 text-right">
                                  {b.complianceRate}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              {b.nonCompliant > 0 ? (
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  {b.nonCompliant}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground text-sm">
                                  0
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              {b.overdueCount > 0 ? (
                                <Badge className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-0">
                                  {b.overdueCount}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground text-sm">
                                  0
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {getComplianceBadge(b.complianceRate)}
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon">
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
