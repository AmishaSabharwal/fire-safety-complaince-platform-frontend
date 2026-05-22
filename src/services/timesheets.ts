import { api, extractResults } from "@/lib/api";

export interface Timesheet {
  id: string;
  user: string;
  user_name?: string;
  date: string;
  hours: number;
  activity_type: string;
  description: string | null;
  status: string;
  related_survey: string | null;
  related_work_order: string | null;
  related_quotation: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimesheetSummary {
  total_hours: number;
  draft_hours: number;
  submitted_hours: number;
  approved_hours: number;
  by_activity_type: Record<string, number>;
}

export async function listTimesheets(
  params?: Record<string, any>,
): Promise<Timesheet[]> {
  const res = await api.get<{ count: number; results: Timesheet[] }>(
    "/api/timesheets/",
    params,
  );
  return extractResults(res);
}

export async function createTimesheet(
  data: Partial<Timesheet>,
): Promise<Timesheet> {
  const res = await api.post<{ data: Timesheet }>(
    "/api/timesheets/create/",
    data,
  );
  return res.data;
}

export async function updateTimesheet(
  id: string,
  data: Partial<Timesheet>,
): Promise<Timesheet> {
  const res = await api.patch<{ data: Timesheet }>(
    `/api/timesheets/${id}/`,
    data,
  );
  return res.data;
}

export async function deleteTimesheet(id: string): Promise<void> {
  await api.delete(`/api/timesheets/${id}/delete/`);
}

export async function submitTimesheets(ids: string[]): Promise<void> {
  await api.post("/api/timesheets/submit/", { timesheet_ids: ids });
}

export async function approveTimesheet(id: string): Promise<Timesheet> {
  const res = await api.post<{ data: Timesheet }>(
    `/api/timesheets/${id}/approve/`,
  );
  return res.data;
}

export async function rejectTimesheet(
  id: string,
  rejection_reason?: string,
): Promise<Timesheet> {
  const res = await api.post<{ data: Timesheet }>(
    `/api/timesheets/${id}/reject/`,
    { rejection_reason },
  );
  return res.data;
}

export async function getTimesheetSummary(
  params?: Record<string, any>,
): Promise<TimesheetSummary> {
  const res = await api.get<{ data: TimesheetSummary }>(
    "/api/timesheets/summary/",
    params,
  );
  return res.data;
}
