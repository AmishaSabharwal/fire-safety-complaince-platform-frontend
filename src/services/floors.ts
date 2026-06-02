import { api, extractResults } from "@/lib/api";

export interface Floor {
  id: string;
  building: string;
  building_name?: string;
  floor_name: string;
  floor_number: number;
  block: string | null;
  zone: string | null;
  floor_plan_url: string | null;
  notes: string | null;
  asset_count?: number;
  created_at: string;
  updated_at: string;
  name?: string;
}

export interface FloorDetail extends Floor {
  assets?: Array<{
    id: string;
    name: string;
    asset_type: string | null;
    position_x: number | null;
    position_y: number | null;
    compliance_status: string | null;
  }>;
}

export interface FloorFormMetadata {
  fields?: {
    floor_number?: {
      placeholder?: string;
    };
  };
}

export async function listFloors(
  params?: Record<string, any>,
): Promise<Floor[]> {
  const res = await api.get<{ count: number; results: Floor[] }>(
    "/api/floors/",
    params,
  );
  return extractResults(res);
}

export async function getFloorFormMetadata(): Promise<FloorFormMetadata> {
  const res = await api.get<{ data: FloorFormMetadata }>(
    "/api/floors/form-metadata/",
  );
  return res.data;
}

export async function getFloor(id: string): Promise<FloorDetail> {
  const res = await api.get<{ data: FloorDetail }>(`/api/floors/${id}/`);
  return res.data;
}

export async function createFloor(data: Partial<Floor>): Promise<Floor> {
  const res = await api.post<{ data: Floor }>("/api/floors/create/", data);
  return res.data;
}

export async function updateFloor(
  id: string,
  data: Partial<Floor>,
): Promise<Floor> {
  const res = await api.patch<{ data: Floor }>(
    `/api/floors/${id}/update/`,
    data,
  );
  return res.data;
}

export async function deleteFloor(id: string): Promise<void> {
  await api.delete(`/api/floors/${id}/delete/`);
}

export async function uploadFloorPlan(
  floorId: string,
  file: File,
): Promise<Floor> {
  const res = await api.upload<{ data: Floor }>(
    `/api/floors/${floorId}/floor-plan/`,
    file,
  );
  return res.data;
}
