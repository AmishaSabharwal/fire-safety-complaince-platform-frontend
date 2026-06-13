import { api, extractResults, extractData } from "@/lib/api";

export interface Building {
  id: string;
  customer: string;
  customer_name?: string;
  name: string;
  address: string;
  city: string | null;
  postcode: string | null;
  building_type: string | null;
  total_floors: number;
  year_built: number | null;
  responsible_person_name: string | null;
  responsible_person_email: string | null;
  responsible_person_phone: string | null;
  access_instructions?: string | null;
  reference_code?: string | null;
  notes: string | null;
  floor_count?: number;
  asset_count?: number;
  survey_count?: number;
  created_at: string;
  updated_at: string;
  // Nested customer for compatibility
  customers?: { name: string };
}

export interface BuildingDetail extends Building {
  compliance_summary?: any;
  recent_surveys?: any[];
  work_order_count?: number;
}

export async function listBuildings(
  params?: Record<string, any>,
): Promise<Building[]> {
  const res = await api.get<{ count: number; results: Building[] }>(
    "/api/buildings/",
    params,
  );
  // Map customer_name to nested customers.name for frontend compatibility
  const buildings = extractResults(res);
  return buildings.map((b: any) => ({
    ...b,
    customers: b.customer_name ? { name: b.customer_name } : b.customers,
  }));
}

export async function getBuilding(id: string): Promise<BuildingDetail> {
  const res = await api.get<{ data: BuildingDetail }>(`/api/buildings/${id}/`);
  return res.data;
}

export async function createBuilding(
  data: Partial<Building>,
): Promise<Building> {
  const res = await api.post<{ data: Building }>(
    "/api/buildings/create/",
    data,
  );
  return res.data;
}

export async function updateBuilding(
  id: string,
  data: Partial<Building>,
): Promise<Building> {
  const res = await api.patch<{ data: Building }>(
    `/api/buildings/${id}/update/`,
    data,
  );
  return res.data;
}

export async function deleteBuilding(id: string): Promise<void> {
  await api.delete(`/api/buildings/${id}/delete/`);
}

export async function getBuildingCompliance(id: string): Promise<any> {
  const res = await api.get<{ data: any }>(`/api/buildings/${id}/compliance/`);
  return res.data;
}

export async function getReferenceCode(): Promise<any> {
  const res = await api.get<{ data }>(
    `/api/buildings/generate-reference-code/`,
  );
  return res.data;
}

export type BuildingSitePackDocument = {
  id: string;
  building: string;
  key: string;
  label: string | null;
  file_name: string;
  file_url: string;
  review_url?: string | null;
  uploaded_by: string;
  uploaded_by_name?: string | null;
  created_at: string;
  updated_at: string;
};

export async function listBuildingSitePackDocuments(
  buildingId: string,
  params?: { key?: string },
): Promise<BuildingSitePackDocument[]> {
  const res = await api.get<
    | { data: BuildingSitePackDocument[] }
    | { results: BuildingSitePackDocument[] }
  >(`/api/buildings/${buildingId}/site-packs/`, params || {});
  return extractResults(res);
}

export async function addBuildingSitePackDocument(
  buildingId: string,
  data: {
    key: string;
    label?: string | null;
    file_name: string;
    file_url: string;
  },
): Promise<BuildingSitePackDocument> {
  const res = await api.post<{ data: BuildingSitePackDocument }>(
    `/api/buildings/${buildingId}/site-packs/`,
    data,
  );
  return res.data;
}
