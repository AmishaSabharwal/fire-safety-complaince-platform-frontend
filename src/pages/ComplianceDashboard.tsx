import { useMemo } from "react";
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
} from "lucide-react";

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
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Overall Compliance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{overallRate}%</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {totalCompliant} of {totalAssets} assets across{" "}
                    {totalBuildings} buildings
                  </p>
                </CardContent>
              </Card>

              <Card
                className={totalNonCompliant > 0 ? "border-destructive/30" : ""}
              >
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Non-Compliant Assets
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-destructive">
                    {totalNonCompliant}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Across all buildings
                  </p>
                </CardContent>
              </Card>

              <Card className={totalOverdue > 0 ? "border-amber-500/30" : ""}>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Overdue Inspections
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-amber-600">
                    {totalOverdue}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Past inspection due date
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" />
                    Total Buildings
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{totalBuildings}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    With {totalAssets} total assets
                  </p>
                </CardContent>
              </Card>
            </div>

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
