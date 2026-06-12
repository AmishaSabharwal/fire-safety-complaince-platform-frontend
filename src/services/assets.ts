import { api, extractResults } from "@/lib/api";

export interface Asset {
  id: string;
  floor: string;
  floor_name?: string;
  building_name?: string;
  customer_name?: string;
  image_url?: string | null;
  image_file?: string | null;
  name: string;
  label?: string;
  asset_reference: string;
  asset_type: string;
  manufacturer: string | null;
  model: string | null;
  serial_number: string | null;
  installation_date: string | null;
  last_inspection_date: string | null;
  next_inspection_due: string | null;
  compliance_status: string;
  position_x: number | null;
  position_y: number | null;
  notes: string | null;
  model_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssetDetail extends Asset {
  parts?: any[];
  survey_count?: number;
  work_order_count?: number;
  fire_rating?: string | null;
  asset_category?: string | null;
  certification_number?: string | null;
  warranty_expiry?: string | null;
  last_service_date?: string | null;
  service_interval_months?: number | null;
}

export interface AssetStats {
  compliant: number;
  non_compliant: number;
  requires_inspection: number;
  not_inspected: number;
  work_in_progress: number;
}

export interface AssetQrDetail {
  asset: {
    id: string;
    reference: string;
    name?: string | null;
    type?: string | null;
    image_url?: string | null;
  };
  company: {
    id: string | null;
    name: string | null;
  };
  building: {
    id: string | null;
    name: string | null;
    address: string | null;
  };
  floor: {
    id: string | null;
    name: string | null;
    number: number | null;
    map_url: string | null;
  };
  compliance: {
    status: string | null;
  };
  survey: {
    total: number;
    latest_status: string | null;
    latest_date: string | null;
  };
  warranty: {
    expiry: string | null;
  };
}

export async function listAssets(
  params?: Record<string, any>,
): Promise<Asset[]> {
  const res = await api.get<{ count: number; results: Asset[] }>(
    "/api/assets/",
    params,
  );
  return extractResults(res);
}

export async function getAsset(id: string): Promise<AssetDetail> {
  const res = await api.get<{ data: AssetDetail }>(`/api/assets/${id}/`);
  return res.data;
}

export async function getAssetQrDetail(id: string): Promise<AssetQrDetail> {
  const res = await api.get<{ data: AssetQrDetail }>(`/api/assets/${id}/qr/`);
  return res.data;
}

export async function getAssetReference(): Promise<{
  asset_reference: string;
}> {
  const res = await api.get<{ data }>(`/api/assets/generate-asset-reference/`);
  return res.data;
}

export async function createAsset(data: Partial<Asset>): Promise<Asset> {
  const res = await api.post<{ data: Asset }>("/api/assets/create/", data);
  return res.data;
}

export async function updateAsset(
  id: string,
  data: Partial<Asset>,
): Promise<Asset> {
  const res = await api.patch<{ data: Asset }>(
    `/api/assets/${id}/update/`,
    data,
  );
  return res.data;
}

export async function deleteAsset(id: string): Promise<void> {
  await api.delete(`/api/assets/${id}/`);
}

export async function getAssetStats(): Promise<AssetStats> {
  const res = await api.get<{ data: AssetStats }>("/api/assets/stats/");
  return res.data;
}

export async function linkPartToAsset(
  assetId: string,
  partId: string,
): Promise<any> {
  const res = await api.post<{ data: any }>(`/api/assets/${assetId}/parts/`, {
    part: partId,
  });
  return res.data;
}

export async function removePartFromAsset(
  assetId: string,
  partId: string,
): Promise<void> {
  await api.delete(`/api/assets/${assetId}/parts/${partId}/`);
}

export async function getAssetSurveyHistory(assetId: string): Promise<any[]> {
  const res = await api.get(`/api/assets/${assetId}/surveys/`);
  return extractResults(res);
}

export async function updateAssetPosition(
  assetId: string,
  positionX: number,
  positionY: number,
): Promise<Asset> {
  const res = await api.patch<{ data: Asset }>(
    `/api/assets/${assetId}/position/`,
    {
      floor_plan_x: positionX,
      floor_plan_y: positionY,
    },
  );
  return res.data;
}
