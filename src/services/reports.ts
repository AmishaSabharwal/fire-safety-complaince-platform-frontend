import { api } from "@/lib/api";

export interface DashboardStats {
  totalCustomers: number;
  totalBuildings: number;
  totalAssets: number;
  complianceBreakdown: {
    compliant: number;
    non_compliant: number;
    requires_inspection: number;
    not_inspected: number;
    work_in_progress: number;
  };
  surveyStats: {
    draft: number;
    in_progress: number;
    completed: number;
    submitted: number;
  };
  defectsBySeverity: {
    critical: number;
    major: number;
    minor: number;
  };
  openWorkOrders: number;
  totalWorkOrders: number;
}

export interface DashboardCharts {
  compliance_chart: any;
  survey_chart: any;
  defect_chart: any;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const res = await api.get<{ data: any }>("/api/dashboard/stats/");
  const d = res.data;
  // Map backend field names to frontend expected format
  return {
    totalCustomers: d.total_customers ?? d.totalCustomers ?? 0,
    totalBuildings: d.total_buildings ?? d.totalBuildings ?? 0,
    totalAssets: d.total_assets ?? d.totalAssets ?? 0,
    complianceBreakdown: d.compliance_breakdown ??
      d.complianceBreakdown ?? {
        compliant: 0,
        non_compliant: 0,
        requires_inspection: 0,
        not_inspected: 0,
        work_in_progress: 0,
      },
    surveyStats: d.survey_stats ??
      d.surveyStats ?? {
        draft: 0,
        in_progress: 0,
        completed: 0,
        submitted: 0,
      },
    defectsBySeverity: d.defects_by_severity ??
      d.defectsBySeverity ?? {
        critical: 0,
        major: 0,
        minor: 0,
      },
    openWorkOrders: d.open_work_orders ?? d.openWorkOrders ?? 0,
    totalWorkOrders: d.total_work_orders ?? d.totalWorkOrders ?? 0,
  };
}

export async function getDashboardCharts(): Promise<DashboardCharts> {
  const res = await api.get<{ data: DashboardCharts }>(
    "/api/dashboard/charts/",
  );
  return res.data;
}

export async function getSurveyReport(
  params?: Record<string, any>,
): Promise<any> {
  const res = await api.get<{ data: any }>("/api/reports/surveys/", params);
  return res.data;
}

export async function getWorkOrderReport(
  params?: Record<string, any>,
): Promise<any> {
  const res = await api.get<{ data: any }>("/api/reports/work-orders/", params);
  return res.data;
}

export async function getComplianceReport(
  params?: Record<string, any>,
): Promise<any> {
  const res = await api.get<{ data: any }>("/api/reports/compliance/", params);
  return res.data;
}

export async function getTimesheetReport(
  params?: Record<string, any>,
): Promise<any> {
  const res = await api.get<{ data: any }>("/api/reports/timesheets/", params);
  return res.data;
}

export async function getAnalytics(): Promise<any> {
  const res = await api.get<{ data: any }>("/api/analytics/");
  return res.data;
}
