import { api, extractResults, extractData } from "@/lib/api";

export interface FRA {
  id: string;
  job_number: string;
  fra_type: string;
  customer_name: string;
  building_name: string;
  due_date: string;
  status: "in_progress" | "assigned" | "draft" | "completed" | "on_hold";
  progress_percentage: number;
  created_at: string;
  documents?: any[];
  site_address?: string;
  action_required?: string;
  description?: string;
  customer?: string;
  building?: string;
  floors?: string[];
  assets_scope?: any[];
}

export const listFRAs = async (params?: any) => {
  const response = await api.get("/api/fra/", params);
  return extractResults(response);
};

export const getFRA = async (id: string) => {
  const response = await api.get(`/api/fra/${id}/`);
  return extractData(response);
};

export const getJobNumber = async () => {
  const response = await api.get("/api/fra/generate-job-number/");
  return extractData(response);
};

export const createFRA = async (data: any) => {
  const response = await api.post("/api/fra/create/", data);
  return extractData(response);
};

export const updateFRA = async (id: string, data: any) => {
  const response = await api.patch(`/api/fra/${id}/update/`, data);
  return extractData(response);
};

export const deleteFRA = async (id: string) => {
  const response = await api.delete(`/api/fra/${id}/delete/`);
  return extractData(response);
};

export const uploadFRADocument = async (file: File) => {
  const response = await api.upload("/api/fra/upload-document/", file);
  return extractData(response);
};

export const getFRAReportData = async (id: string) => {
  const response = await api.get(`/api/fra/${id}/report/`);
  return extractData(response);
};

export const downloadFRAProjectSummaryPdf = async (
  fraId: string,
  jobNumber?: string,
): Promise<void> => {
  const { blob, filename } = await api.getBlob(
    `/api/reports/fra/${fraId}/pdf/`,
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `project_summary_${jobNumber || fraId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
