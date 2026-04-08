import { api, extractResults } from '@/lib/api';

export interface ComplianceProfile {
  id: string;
  name: string;
  country: string;
  standard_reference: string | null;
  description: string | null;
  gap_tolerance_mm: number | null;
  inspection_frequency_months: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganisationCompliance {
  id: string;
  compliance_profile: string;
  compliance_profile_name?: string;
  is_active: boolean;
  created_at: string;
}

export interface ComplianceDashboardData {
  buildings: Array<{
    id: string;
    name: string;
    customer_name: string;
    compliance_rate: number;
    total_assets: number;
    compliant_assets: number;
    non_compliant_assets: number;
    overdue_count: number;
  }>;
  overall_rate: number;
}

export async function getComplianceDashboard(): Promise<ComplianceDashboardData> {
  const res = await api.get<{ data: ComplianceDashboardData }>('/api/compliance/dashboard/');
  return res.data;
}

export async function listComplianceProfiles(): Promise<ComplianceProfile[]> {
  const res = await api.get<{ count: number; results: ComplianceProfile[] }>('/api/compliance/profiles/');
  return extractResults(res);
}

export async function createComplianceProfile(data: Partial<ComplianceProfile>): Promise<ComplianceProfile> {
  const res = await api.post<{ data: ComplianceProfile }>('/api/compliance/profiles/', data);
  return res.data;
}

export async function updateComplianceProfile(id: string, data: Partial<ComplianceProfile>): Promise<ComplianceProfile> {
  const res = await api.patch<{ data: ComplianceProfile }>(`/api/compliance/profiles/${id}/`, data);
  return res.data;
}

export async function deleteComplianceProfile(id: string): Promise<void> {
  await api.delete(`/api/compliance/profiles/${id}/`);
}

export async function listOrganisationCompliance(): Promise<OrganisationCompliance[]> {
  const res = await api.get<{ count: number; results: OrganisationCompliance[] }>('/api/compliance/organisation/');
  return extractResults(res);
}

export async function createOrganisationCompliance(data: { compliance_profile: string }): Promise<OrganisationCompliance> {
  const res = await api.post<{ data: OrganisationCompliance }>('/api/compliance/organisation/', data);
  return res.data;
}

export async function updateOrganisationCompliance(id: string, data: Partial<OrganisationCompliance>): Promise<OrganisationCompliance> {
  const res = await api.patch<{ data: OrganisationCompliance }>(`/api/compliance/organisation/${id}/`, data);
  return res.data;
}
