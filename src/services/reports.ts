import { api } from "@/lib/api";

export interface DashboardStats {
  totalCustomers: number;
  totalBuildings: number;
  totalAssets: number;
  complianceRate: number;
  activeSurveys: number;
  openWorkOrders: number;
  overdueWorkOrders: number;
  nonCompliantAssets: number;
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
    complianceRate: d.compliance_rate ?? 0,
    activeSurveys: d.active_surveys ?? 0,
    openWorkOrders: d.open_work_orders ?? d.openWorkOrders ?? 0,
    overdueWorkOrders: d.overdue_work_orders ?? 0,
    nonCompliantAssets: d.non_compliant_assets ?? 0,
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
