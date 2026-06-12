import { api, extractResults, type BlobResponse } from "@/lib/api";

export interface WorkOrder {
  id: string;
  work_order_number: string;
  job_number?: string | null;
  status: string;
  priority: string | null;
  customer: string;
  customer_name?: string;
  building: string;
  building_name?: string;
  quotation: string | null;
  survey_id?: string | null;
  survey_date?: string | null;
  survey_status?: string | null;
  surveyor_name?: string | null;
  assigned_to: string | null;
  assigned_to_name?: string;
  team: string | null;
  team_name?: string;
  description: string | null;
  start_date?: string | null;
  due_date: string | null;
  completed_at: string | null;
  estimated_cost: string | null;
  actual_cost: string | null;
  notes: string | null;
  defect_count?: number;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderDefect {
  id: string;
  work_order: string;
  asset: string | null;
  description: string;
  component: string | null;
  severity: string;
  status: string;
  before_photo_url: string | null;
  after_photo_url: string | null;
  defect_id?: string | null;
  source_defect_id?: string | null;
  notes: string | null;
  quotation_item: string | null;
  created_at: string;
}

export interface WorkOrderMaterial {
  id: string;
  work_order: string;
  name: string;
  quantity: number;
  unit_cost: string;
  total_cost: string;
  part: string | null;
  notes: string | null;
  created_at: string;
}

export interface WorkOrderDocument {
  id: string;
  work_order: string;
  document_type: string;
  file_url: string;
  review_url?: string | null;
  file_name?: string;
  name: string;
  uploaded_by: string | null;
  created_at: string;
}

export interface CompletedJob {
  id: string;
  work_order: string;
  job_number: string;
  work_order_number: string;
  customer: string | null;
  building: string | null;
  assigned_to: string | null;
  team: string | null;
  completed_at: string;
  actual_cost: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderDetail extends WorkOrder {
  defects?: WorkOrderDefect[];
  materials?: WorkOrderMaterial[];
  documents?: WorkOrderDocument[];
  declarations?: any[];
}

export interface WorkOrderStats {
  total_count: number;
  status_counts: Record<string, number>;
  priority_counts: Record<string, number>;
  total_estimated_cost: string;
  total_actual_cost: string;
  overdue_count: number;
}

export async function listWorkOrders(
  params?: Record<string, any>,
): Promise<WorkOrder[]> {
  const res = await api.get<{ count: number; results: WorkOrder[] }>(
    "/api/work-orders/",
    params,
  );
  return extractResults(res);
}

export async function listWorkOrdersDropdown(): Promise<
  { id: string; work_order_number: string; job_number?: string | null }[]
> {
  const res = await api.get<any>("/api/work-orders/dropdown/");
  return extractResults(res);
}

export async function getWorkOrder(id: string): Promise<WorkOrderDetail> {
  const res = await api.get<{ data: WorkOrderDetail }>(
    `/api/work-orders/${id}/`,
  );
  return res.data;
}

export async function updateWorkOrder(
  id: string,
  data: Partial<WorkOrder>,
): Promise<WorkOrder> {
  const res = await api.patch<{ data: WorkOrder }>(
    `/api/work-orders/${id}/update/`,
    data,
  );
  return res.data;
}

export async function completeWorkOrderJob(id: string): Promise<CompletedJob> {
  const res = await api.post<{ data: CompletedJob }>(
    `/api/work-orders/${id}/complete-job/`,
    {},
  );
  return res.data;
}

export async function assignWorkOrder(
  id: string,
  data: {
    assigned_to?: string;
    team?: string;
    start_date?: string | null;
    due_date?: string | null;
  },
): Promise<WorkOrder> {
  const res = await api.patch<{ data: WorkOrder }>(
    `/api/work-orders/${id}/assign/`,
    data,
  );
  return res.data;
}

export async function approveWorkOrder(
  id: string,
  data: { action: string; notes?: string },
): Promise<WorkOrder> {
  const res = await api.post<{ data: WorkOrder }>(
    `/api/work-orders/${id}/approve/`,
    data,
  );
  return res.data;
}

export async function getWorkOrderStats(): Promise<WorkOrderStats> {
  const res = await api.get<{ data: WorkOrderStats }>(
    "/api/work-orders/stats/",
  );
  return res.data;
}

export async function getWorkOrderCalendar(month: string): Promise<any[]> {
  const res = await api.get<{ data: any[] }>("/api/work-orders/calendar/", {
    month,
  });
  return res.data;
}

export async function getWorkOrderApprovals(): Promise<WorkOrder[]> {
  const res = await api.get<{ count: number; results: WorkOrder[] }>(
    "/api/work-orders/approvals/",
  );
  return extractResults(res);
}

// Defects
export async function listWorkOrderDefects(
  woId: string,
): Promise<WorkOrderDefect[]> {
  const res = await api.get<
    { data: WorkOrderDefect[] } | { results: WorkOrderDefect[] }
  >(`/api/work-orders/${woId}/defects/`);
  return extractResults(res);
}

export interface WorkOrderPlanTask {
  id: string;
  task: string;
  component: string | null;
  severity: string | null;
}

export async function listWorkOrderPlanTasks(
  woId: string,
): Promise<WorkOrderPlanTask[]> {
  const res = await api.get<{ data: WorkOrderPlanTask[] }>(
    `/api/work-orders/${woId}/plan-tasks/`,
  );
  return res.data ?? [];
}

export async function listWorkOrderAssets(
  woId: string,
  params?: { page?: number; search?: string },
): Promise<{
  count: number;
  next: string | null;
  previous: string | null;
  results: any[];
}> {
  const res = await api.get(`/api/work-orders/${woId}/assets/`, {
    page: params?.page,
    search: params?.search,
  });
  return res?.data || res;
}

export async function addWorkOrderDefect(
  woId: string,
  data: Partial<WorkOrderDefect>,
): Promise<WorkOrderDefect> {
  const res = await api.post<{ data: WorkOrderDefect }>(
    `/api/work-orders/${woId}/defects/`,
    data,
  );
  return res.data;
}

export async function updateWorkOrderDefect(
  woId: string,
  defectId: string,
  data: Partial<WorkOrderDefect>,
): Promise<WorkOrderDefect> {
  const res = await api.patch<{ data: WorkOrderDefect }>(
    `/api/work-orders/${woId}/defects/${defectId}/`,
    data,
  );
  return res.data;
}

export async function completeWorkOrderDefect(
  woId: string,
  defectId: string,
  data: { details: string; images?: File[] },
): Promise<WorkOrderDefect> {
  const formData = new FormData();
  formData.append("details", data.details);
  (data.images || []).forEach((image) => formData.append("images", image));
  const res = await api.post<{ data: WorkOrderDefect }>(
    `/api/work-orders/${woId}/defects/${defectId}/complete/`,
    formData,
  );
  return res.data;
}

export async function declareDefect(
  woId: string,
  defectId: string,
  data: any,
): Promise<any> {
  const res = await api.post<{ data: any }>(
    `/api/work-orders/${woId}/defects/${defectId}/declare/`,
    data,
  );
  return res.data;
}

export type WorkOrderAiPlanTask = { defect_id: string; task: string };

export async function generateWorkOrderPlanTasksAi(
  woId: string,
  params?: { defect_ids?: string[] },
): Promise<WorkOrderAiPlanTask[]> {
  const res = await api.post<
    | {
        status: string;
        message: string;
        data: { tasks: WorkOrderAiPlanTask[] };
      }
    | { data: { tasks: WorkOrderAiPlanTask[] } }
    | { tasks: WorkOrderAiPlanTask[] }
  >(`/api/work-orders/${woId}/plan/ai/`, params || {});
  return (res as any)?.data?.tasks || (res as any)?.tasks || [];
}

export async function optimizeWorkOrderPlanTaskAi(
  woId: string,
  params: { defect_id: string; manual_task: string },
): Promise<{ defect_id: string; task: string }> {
  const res = await api.post<
    | {
        status: string;
        message: string;
        data: { defect_id: string; task: string };
      }
    | { data: { defect_id: string; task: string } }
    | { defect_id: string; task: string }
  >(`/api/work-orders/${woId}/plan/optimize/`, params);
  return (
    (res as any)?.data ||
    (res as any) || { defect_id: params.defect_id, task: params.manual_task }
  );
}

// Materials
export async function listWorkOrderMaterials(
  woId: string,
): Promise<WorkOrderMaterial[]> {
  const res = await api.get<
    { data: WorkOrderMaterial[] } | { results: WorkOrderMaterial[] }
  >(`/api/work-orders/${woId}/materials/`);
  return extractResults(res);
}

export async function addWorkOrderMaterial(
  woId: string,
  data: Partial<WorkOrderMaterial>,
): Promise<WorkOrderMaterial> {
  const res = await api.post<{ data: WorkOrderMaterial }>(
    `/api/work-orders/${woId}/materials/`,
    data,
  );
  return res.data;
}

export async function updateWorkOrderMaterial(
  woId: string,
  materialId: string,
  data: Partial<WorkOrderMaterial>,
): Promise<WorkOrderMaterial> {
  const res = await api.patch<{ data: WorkOrderMaterial }>(
    `/api/work-orders/${woId}/materials/${materialId}/`,
    data,
  );
  return res.data;
}

export async function deleteWorkOrderMaterial(
  woId: string,
  materialId: string,
): Promise<void> {
  await api.delete(`/api/work-orders/${woId}/materials/${materialId}/delete/`);
}

// Documents
export async function listWorkOrderDocuments(
  woId: string,
): Promise<WorkOrderDocument[]> {
  const res = await api.get<
    { data: WorkOrderDocument[] } | { results: WorkOrderDocument[] }
  >(`/api/work-orders/${woId}/documents/`);
  return extractResults(res);
}

export async function addWorkOrderDocument(
  woId: string,
  data: Partial<WorkOrderDocument> & { file_name?: string },
): Promise<WorkOrderDocument> {
  const res = await api.post<{ data: WorkOrderDocument }>(
    `/api/work-orders/${woId}/documents/`,
    data,
  );
  return res.data;
}

export async function deleteWorkOrderDocument(
  woId: string,
  docId: string,
): Promise<void> {
  await api.delete(`/api/work-orders/${woId}/documents/${docId}/delete/`);
}

export async function signDocument(
  documentId: string,
  data: { signature_text: string },
): Promise<any> {
  const res = await api.post<{ data: any }>(
    `/api/documents/${documentId}/sign/`,
    data,
  );
  return res.data;
}

export async function getWorkOrderPdf(
  workOrderId: string,
): Promise<BlobResponse> {
  return api.getBlob(`/api/work-orders/${workOrderId}/pdf/`);
}

export async function downloadWorkOrderPdf(
  workOrderId: string,
  filename?: string,
): Promise<void> {
  const { blob, filename: apiFilename } = await getWorkOrderPdf(workOrderId);

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename || apiFilename || `WorkOrder_${workOrderId}.pdf`;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
