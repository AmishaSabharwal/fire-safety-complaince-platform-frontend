import { api, extractResults } from "@/lib/api";

export interface Quotation {
  id: string;
  quotation_number: string;
  building_survey: string | null;
  customer: string;
  customer_name?: string;
  building: string;
  building_name?: string;
  status: string;
  subtotal: string;
  tax_amount: string;
  total_amount: string;
  discount_percentage: string | null;
  discount_amount?: string | null;
  notes: string | null;
  terms_and_conditions?: string | null;
  valid_until: string | null;
  sent_at?: string | null;
  accepted_at?: string | null;
  rejection_remarks?: string | null;
  rejection_signature?: string | null;
  rejected_by?: string | null;
  rejected_by_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuotationItem {
  id: string;
  quotation: string;
  asset: string | null;
  asset_name?: string;
  description: string;
  quantity: number;
  unit_cost: string;
  total_cost: string;
  defect_reference: string | null;
  created_at: string;
}

export interface QuotationDetail extends Quotation {
  items?: QuotationItem[];
}

export async function listQuotations(
  params?: Record<string, any>,
): Promise<Quotation[]> {
  const res = await api.get<{ count: number; results: Quotation[] }>(
    "/api/quotations/",
    params,
  );
  return extractResults(res);
}

export async function getQuotation(id: string): Promise<QuotationDetail> {
  const res = await api.get<{ data: QuotationDetail }>(
    `/api/quotations/${id}/`,
  );
  return res.data;
}

export async function updateQuotation(
  id: string,
  data: any,
): Promise<Quotation> {
  const res = await api.patch<{ data: Quotation }>(
    `/api/quotations/${id}/update/`,
    data,
  );
  return res.data;
}

export async function updateQuotationStatus(
  id: string,
  statusValue: string,
  rejectionRemarks?: string,
  rejectionSignature?: string,
): Promise<Quotation> {
  const res = await api.patch<{ data: Quotation }>(
    `/api/quotations/${id}/status/`,
    {
      status: statusValue,
      rejection_remarks: rejectionRemarks,
      rejection_signature: rejectionSignature,
    },
  );
  return res.data;
}

export async function deleteQuotation(id: string): Promise<void> {
  await api.delete(`/api/quotations/${id}/delete/`);
}

export async function generateWorkOrdersFromQuotation(
  quotationId: string,
): Promise<any> {
  // Send an explicit JSON body so the backend consistently parses request.data as an object.
  const res = await api.post<{ data: any }>(
    `/api/quotations/${quotationId}/generate-work-orders/`,
    {},
  );
  return res.data;
}

export async function downloadQuotationPdf(id: string): Promise<void> {
  const { blob, filename } = await api.getBlob(`/api/quotations/${id}/pdf/`);

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `Quotation_${id}.pdf`;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function getQuotationPreview(id: string): Promise<string> {
  const { blob } = await api.getBlob(`/api/quotations/${id}/pdf/`);

  return URL.createObjectURL(blob);
}
