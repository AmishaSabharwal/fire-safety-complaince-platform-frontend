import { api } from "@/lib/api";

export interface SorApiItem {
    id: string;
    sor_code: string;
    short_description: string;
    description: string;
    category: string;
    price: string;
    unit: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface CreateSorPayload {
    short_description: string;
    description: string;
    sor_code: string;
    category: string;
    price: string;
    unit: string;
}

export interface SorListResponse {
    count: number;
    results: SorApiItem[];
}

export interface SorListParams {
    page: number;
    page_size: number;
    search: string;
}

export interface BulkUploadFailure {
    row_number: number;
    message: string;
}

export interface BulkUploadResponse {
    created_count: number;
    failures: BulkUploadFailure[];
    items?: SorApiItem[];
}

export interface UpdateSorPayload {
  short_description?: string;
  description?: string;
  sor_code?: string;
  category?: string;
  price?: string;
  unit?: string;
}

export interface SorCategory {
    id: string;
    name: string;
}

export interface SorUnit {
    id: string;
    name: string;
}

export async function getSORCode(): Promise<{ sor_code: string }> {
    const res = await api.get<{ data: { sor_code: string } }>(
        `/api/sor/generate-sor-number/`
    );
    return res.data;
}

export async function createSor(payload: CreateSorPayload): Promise<void> {
    await api.post("/api/sor/", payload);
}

export async function getSorList(
    params: SorListParams
): Promise<SorListResponse> {
    const res = await api.get<{ data: SorListResponse }>("/api/sor/", {
        ...params,
        _t: Date.now(),
    });
    return res.data;
}

export async function bulkUploadSors(
    file: File
): Promise<BulkUploadResponse> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await api.post<{ data: BulkUploadResponse }>(
        "/api/sor/bulk/",
        formData
    );
    return res.data;
}

export async function getSorById(id: string): Promise<SorApiItem> {
    const res = await api.get<{ data: SorApiItem }>(`/api/sor/${id}/`);
    return res.data;
}

export async function updateSor(id: string, payload: UpdateSorPayload): Promise<SorApiItem> {
  const res = await api.patch<{ data: SorApiItem }>(`/api/sor/${id}/update/`, payload);
  return res.data;
}

export async function getSorCategories(): Promise<SorCategory[]> {
  const res = await api.get<{ data: SorCategory[] }>("/api/sor/categories/");
  return res.data;
}

export async function getSorUnits(): Promise<SorUnit[]> {
  const res = await api.get<{ data: SorUnit[] }>("/api/sor/units/");
  return res.data;
}