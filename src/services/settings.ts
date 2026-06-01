import { api, extractResults } from "@/lib/api";

export interface CompanyProfile {
  id: string;
  company_name: string | null;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  registration_number: string | null;
  vat_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectLibraryItem {
  id: string;
  defect_name: string;
  description: string | null;
  severity: string;
  component: string | null;
  asset_type: string | null;
  estimated_cost_min: string | null;
  estimated_cost_max: string | null;
  remediation_action: string | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionChecklist {
  id: string;
  asset_type: string;
  checklist_code: string;
  enabled: boolean;
  created_at: string;
}

export interface CustomChecklistItem {
  id: string;
  asset_type: string;
  label: string;
  description: string | null;
  is_required: boolean;
  sort_order: number;
  created_at: string;
}

export interface CustomStatus {
  id: string;
  entity_type: string;
  status_key: string;
  label: string;
  color: string | null;
  sort_order: number;
  created_at: string;
}

export interface SurveyFormField {
  id: string;
  asset_type: string;
  field_name: string;
  field_type: string;
  label: string;
  is_required: boolean;
  options: any;
  sort_order: number;
  created_at: string;
}

export interface ApprovalWorkflow {
  id: string;
  name: string;
  entity_type: string;
  steps: any[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Company Profile
export async function getCompanyProfile(): Promise<CompanyProfile> {
  const res = await api.get<{ data: CompanyProfile }>("/api/settings/company/");
  return res.data;
}

export async function updateCompanyProfile(
  data: Partial<CompanyProfile>,
): Promise<CompanyProfile> {
  const res = await api.patch<{ data: CompanyProfile }>(
    "/api/settings/company/",
    data,
  );
  return res.data;
}

export async function uploadCompanyLogo(file: File): Promise<CompanyProfile> {
  const res = await api.upload<{ data: CompanyProfile }>(
    "/api/settings/company/logo/",
    file,
    "logo",
  );
  return res.data;
}

// Defect Library
export async function listDefectLibrary(
  params?: Record<string, any>,
): Promise<DefectLibraryItem[]> {
  const res = await api.get<{ count: number; results: DefectLibraryItem[] }>(
    "/api/settings/defect-library/",
    params,
  );
  return extractResults(res);
}

export async function createDefectLibraryItem(
  data: Partial<DefectLibraryItem>,
): Promise<DefectLibraryItem> {
  const res = await api.post<{ data: DefectLibraryItem }>(
    "/api/settings/defect-library/",
    data,
  );
  return res.data;
}

export async function updateDefectLibraryItem(
  id: string,
  data: Partial<DefectLibraryItem>,
): Promise<DefectLibraryItem> {
  const res = await api.patch<{ data: DefectLibraryItem }>(
    `/api/settings/defect-library/${id}/`,
    data,
  );
  return res.data;
}

export async function deleteDefectLibraryItem(id: string): Promise<void> {
  await api.delete(`/api/settings/defect-library/${id}/`);
}

// Inspection Checklists
export async function listChecklists(): Promise<InspectionChecklist[]> {
  const res = await api.get<{ count: number; results: InspectionChecklist[] }>(
    "/api/settings/checklists/",
  );
  return extractResults(res);
}

export async function updateChecklist(
  id: string,
  data: Partial<InspectionChecklist>,
): Promise<InspectionChecklist> {
  const res = await api.patch<{ data: InspectionChecklist }>(
    `/api/settings/checklists/${id}/`,
    data,
  );
  return res.data;
}

// Custom Checklist Items
export async function listCustomChecklistItems(
  params?: Record<string, any>,
): Promise<CustomChecklistItem[]> {
  const res = await api.get<{ count: number; results: CustomChecklistItem[] }>(
    "/api/settings/custom-checklist-items/",
    params,
  );
  return extractResults(res);
}

export async function createCustomChecklistItem(
  data: Partial<CustomChecklistItem>,
): Promise<CustomChecklistItem> {
  const res = await api.post<{ data: CustomChecklistItem }>(
    "/api/settings/custom-checklist-items/",
    data,
  );
  return res.data;
}

export async function updateCustomChecklistItem(
  id: string,
  data: Partial<CustomChecklistItem>,
): Promise<CustomChecklistItem> {
  const res = await api.patch<{ data: CustomChecklistItem }>(
    `/api/settings/custom-checklist-items/${id}/`,
    data,
  );
  return res.data;
}

export async function deleteCustomChecklistItem(id: string): Promise<void> {
  await api.delete(`/api/settings/custom-checklist-items/${id}/`);
}

// Custom Statuses
export async function listCustomStatuses(
  params?: Record<string, any>,
): Promise<CustomStatus[]> {
  const res = await api.get<{ count: number; results: CustomStatus[] }>(
    "/api/settings/custom-statuses/",
    params,
  );
  return extractResults(res);
}

export async function createCustomStatus(
  data: Partial<CustomStatus>,
): Promise<CustomStatus> {
  const res = await api.post<{ data: CustomStatus }>(
    "/api/settings/custom-statuses/",
    data,
  );
  return res.data;
}

export async function deleteCustomStatus(id: string): Promise<void> {
  await api.delete(`/api/settings/custom-statuses/${id}/`);
}

// Survey Form Fields
export async function listSurveyFormFields(
  params?: Record<string, any>,
): Promise<SurveyFormField[]> {
  const res = await api.get<{ count: number; results: SurveyFormField[] }>(
    "/api/settings/survey-form-fields/",
    params,
  );
  return extractResults(res);
}

export async function createSurveyFormField(
  data: Partial<SurveyFormField>,
): Promise<SurveyFormField> {
  const res = await api.post<{ data: SurveyFormField }>(
    "/api/settings/survey-form-fields/",
    data,
  );
  return res.data;
}

export async function updateSurveyFormField(
  id: string,
  data: Partial<SurveyFormField> & Record<string, any>,
): Promise<SurveyFormField> {
  const res = await api.patch<{ data: SurveyFormField }>(
    `/api/settings/survey-form-fields/${id}/`,
    data,
  );
  return res.data;
}

export async function deleteSurveyFormField(id: string): Promise<void> {
  await api.delete(`/api/settings/survey-form-fields/${id}/`);
}

// Approval Workflows
export async function listApprovalWorkflows(): Promise<ApprovalWorkflow[]> {
  const res = await api.get<{ count: number; results: ApprovalWorkflow[] }>(
    "/api/settings/approval-workflows/",
  );
  return extractResults(res);
}

export async function createApprovalWorkflow(
  data: Partial<ApprovalWorkflow>,
): Promise<ApprovalWorkflow> {
  const res = await api.post<{ data: ApprovalWorkflow }>(
    "/api/settings/approval-workflows/",
    data,
  );
  return res.data;
}

export async function updateApprovalWorkflow(
  id: string,
  data: Partial<ApprovalWorkflow>,
): Promise<ApprovalWorkflow> {
  const res = await api.patch<{ data: ApprovalWorkflow }>(
    `/api/settings/approval-workflows/${id}/`,
    data,
  );
  return res.data;
}

export async function deleteApprovalWorkflow(id: string): Promise<void> {
  await api.delete(`/api/settings/approval-workflows/${id}/`);
}
