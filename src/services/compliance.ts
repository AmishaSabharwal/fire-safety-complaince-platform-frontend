import { api, extractResults } from "@/lib/api";

// Backend-driven profile record used by the settings UI.
// JSON-ish fields are left as `unknown` because the API can return objects or JSON strings.
export interface ComplianceDbProfile {
  id: string;
  country_code: string;
  country_name: string;
  standards: unknown;
  gap_tolerances: unknown;
  inspection_frequencies: unknown;
  compliance_rules: unknown;
  report_config: unknown;
  created_at?: string;
  updated_at?: string;
}

export interface OrganisationCompliance {
  id: string;
  compliance_profile: string;
  compliance_profile_name?: string;
  enabled?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  // Some endpoints return an embedded profile object under these keys.
  compliance_profile_detail?: Partial<ComplianceDbProfile> & { id?: string };
  compliance_profiles?: Partial<ComplianceDbProfile> & { id?: string };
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
  const res = await api.get<{ data: ComplianceDashboardData }>(
    "/api/compliance/dashboard/",
  );
  return res.data;
}

export async function listComplianceProfiles(): Promise<ComplianceDbProfile[]> {
  const res = await api.get<{ count: number; results: ComplianceDbProfile[] }>(
    "/api/compliance/profiles/",
  );
  return extractResults(res);
}

export async function createComplianceProfile(
  data: Partial<ComplianceDbProfile>,
): Promise<ComplianceDbProfile> {
  const res = await api.post<{ data: ComplianceDbProfile }>(
    "/api/compliance/profiles/",
    data,
  );
  return res.data;
}

export async function updateComplianceProfile(
  id: string,
  data: Partial<ComplianceDbProfile>,
): Promise<ComplianceDbProfile> {
  const res = await api.patch<{ data: ComplianceDbProfile }>(
    `/api/compliance/profiles/${id}/`,
    data,
  );
  return res.data;
}

export async function deleteComplianceProfile(id: string): Promise<void> {
  await api.delete(`/api/compliance/profiles/${id}/`);
}

export async function listOrganisationCompliance(): Promise<
  OrganisationCompliance[]
> {
  const res = await api.get<{
    count: number;
    results: OrganisationCompliance[];
  }>("/api/compliance/organisation/");
  return extractResults(res);
}

export async function createOrganisationCompliance(data: {
  compliance_profile: string;
  enabled?: boolean;
}): Promise<OrganisationCompliance> {
  const res = await api.post<{ data: OrganisationCompliance }>(
    "/api/compliance/organisation/",
    data,
  );
  return res.data;
}

export async function updateOrganisationCompliance(
  id: string,
  data: Partial<OrganisationCompliance>,
): Promise<OrganisationCompliance> {
  const res = await api.patch<{ data: OrganisationCompliance }>(
    `/api/compliance/organisation/${id}/`,
    data,
  );
  return res.data;
}
