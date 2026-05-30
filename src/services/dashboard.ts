import { api } from '@/lib/api';

export const COLORS = {
  green: "#1D9E75",
  blue: "#378ADD",
  amber: "#EF9F27",
  red: "#E24B4A",
  gray: "#888780",
  blueDark: "#185FA5",
  tealLight: "#9FE1CB",
};

export interface RegistrationKPIResponse {
  customer_registration_rate: {
    week_1: number;
    week_2: number;
    week_3: number;
    week_4: number;
  };
  asset_registration_rate: {
    week_1: number;
    week_2: number;
    week_3: number;
    week_4: number;
  };
}

export interface SurveyorCalendarItem {
  surveyor_id: string;
  surveyor_name: string;
  building_name: string;
  survey_date: string;
  status: string;
}

export interface WorkOrderKPI {
  draft_jobs: number;
  pending_jobs: number;
  in_progress_jobs: number;
  completed_jobs: number;
  total_jobs: number;
}

export interface SurveyRecord {
  surveyor_id: string;
  surveyor_name: string;
  survey_date: string;
  floors_surveyed: number;
}

export interface SurveyProductivityResponse {
  average_floors_per_inspector_per_day: number;
  records: SurveyRecord[];
}

export async function getCustomer(): Promise<RegistrationKPIResponse> {
  const res = await api.get<{ data: RegistrationKPIResponse }>(
    "/api/dashboard/registration-kpis/"
  );
  return res.data;
}

export async function getSurveyProductivity(): Promise<SurveyProductivityResponse> {
  const res = await api.get<{ data: SurveyProductivityResponse }>(
    "/api/dashboard/survey-productivity/"
  );
  return res.data;
}

export async function getSurveyorCalendar(): Promise<SurveyorCalendarItem> {
  const res = await api.get<{
    data: { calendar: SurveyorCalendarItem};
  }>("/api/dashboard/surveyor-calendar/");

  return res.data;
}

export async function getTeamCalendar() {
  const res = await api.get("/api/dashboard/team-calendar/");
  return res.data;
}

export async function getMemberCalendar() {
  const res = await api.get("/api/dashboard/member-calendar/");
  return res.data;
}

export async function getWorkOrderKPI(): Promise<WorkOrderKPI> {
  const res = await api.get<{ data: WorkOrderKPI }>(
    "/api/dashboard/work-order-execution-kpis/"
  );

  return res.data;
}

export async function getInspectionCoverage() {
  const res = await api.get("/api/dashboard/inspection-coverage/");
  return res.data;
};

export async function  getDefectKPIs() {
  const res = await api.get("/api/dashboard/defect-kpis/"
  );

  return res.data;
};

export interface OverdueKPIResponse {
  overdue_work_orders: number;
  work_orders_due_this_week: number;
  assets_overdue_inspection: number;
  assets_inspection_due_30d: number;
}

export async function getOverdueKPIs(): Promise<OverdueKPIResponse> {
  const res = await api.get<{ data: OverdueKPIResponse }>(
    "/api/dashboard/overdue-kpis/"
  );
  return res.data;
}
