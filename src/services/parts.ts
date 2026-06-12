import { api, extractResults } from "@/lib/api";

export interface Part {
  id: string;
  part_name: string;
  part_number: string | null;
  category: string | null;
  description: string | null;
  manufacturer: string | null;
  fire_rating: string | null;
  certification_number: string | null;
  is_assembly: boolean;
  current_version: string | null;
  status: string;
  asset_type: string | null;
  datasheet_url: string | null;
  spec_doc_url: string | null;
  installation_guide_url: string | null;
  asset_usage_count?: number;
  created_at: string;
  updated_at: string;
}

export interface PartDetail extends Part {
  components?: PartComponent[];
  images?: PartImage[];
  versions?: PartVersion[];
}

export interface PartComponent {
  id: string;
  parent_part: string;
  child_part: string;
  child_part_name: string;
  created_at: string;
}

export interface PartImage {
  id: string;
  part: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
}

export interface PartVersion {
  id: string;
  part: string;
  version_label: string;
  change_summary: string | null;
  changed_by: string | null;
  changed_by_name: string | null;
  effective_date: string | null;
  spec_doc_url: string | null;
  created_at: string;
}

export async function listParts(params?: Record<string, any>): Promise<Part[]> {
  const res = await api.get<{ count: number; results: Part[] }>(
    "/api/parts/list/",
    params,
  );
  return extractResults(res);
}

export async function getPart(id: string): Promise<PartDetail> {
  const res = await api.get<{ data: PartDetail }>(`/api/parts/${id}/`);
  return res.data;
}

export async function createPart(data: Partial<Part>): Promise<Part> {
  const res = await api.post<{ data: Part }>("/api/parts/create/", data);
  return res.data;
}

export async function updatePart(
  id: string,
  data: Partial<Part>,
): Promise<Part> {
  const res = await api.patch<{ data: Part }>(`/api/parts/${id}/update/`, data);
  return res.data;
}

export async function validatePart(data: Partial<Part>): Promise<void> {
  await api.post("/api/parts/validate/", data);
}

export async function deletePart(id: string): Promise<void> {
  await api.delete(`/api/parts/${id}/`);
}

export async function listPartComponents(
  partId: string,
): Promise<PartComponent[]> {
  const res = await api.get(`/api/parts/${partId}/components/`);
  return extractResults<PartComponent>(res);
}

export async function addPartComponent(
  partId: string,
  childPartId: string,
): Promise<PartComponent> {
  const res = await api.post<{ data: PartComponent }>(
    `/api/parts/${partId}/components/`,
    {
      parent_part: partId,
      child_part: childPartId,
    },
  );
  return res.data;
}

export async function removePartComponent(
  partId: string,
  componentId: string,
): Promise<void> {
  await api.delete(`/api/parts/${partId}/components/${componentId}/`);
}

export async function listPartVersions(partId: string): Promise<PartVersion[]> {
  const res = await api.get(`/api/parts/${partId}/versions/`);
  return extractResults<PartVersion>(res);
}

export async function createPartVersion(
  partId: string,
  data: Partial<PartVersion>,
): Promise<PartVersion> {
  const res = await api.post<{ data: PartVersion }>(
    `/api/parts/${partId}/versions/`,
    data,
  );
  return res.data;
}

export async function listPartImages(partId: string): Promise<PartImage[]> {
  const res = await api.get(`/api/parts/${partId}/images/`);
  return extractResults<PartImage>(res);
}

export async function addPartImage(
  partId: string,
  data: Partial<PartImage>,
): Promise<PartImage> {
  const res = await api.post<{ data: PartImage }>(
    `/api/parts/${partId}/images/`,
    data,
  );
  return res.data;
}

export async function updatePartImage(
  partId: string,
  imageId: string,
  data: Partial<PartImage>,
): Promise<PartImage> {
  const res = await api.patch<{ data: PartImage }>(
    `/api/parts/${partId}/images/${imageId}/`,
    data,
  );
  return res.data;
}

export async function deletePartImage(
  partId: string,
  imageId: string,
): Promise<void> {
  await api.delete(`/api/parts/${partId}/images/${imageId}/`);
}
