import { api, extractResults } from "@/lib/api";

export interface Customer {
  id: string;
  name: string;
  company_logo: string | null;
  account_reference: string | null;
  primary_contact_name: string | null;
  primary_contact_email: string | null;
  primary_contact_phone: string | null;
  address: string | null;
  city: string | null;
  postcode: string | null;
  contract_status: string;
  service_tier: string | null;
  industry_sector: string | null;
  notes: string | null;
  building_count?: number;
  created_at: string;
  updated_at: string;
}

type CustomerPayload = Partial<Customer> | FormData;

export interface CustomerDetail extends Customer {
  survey_count?: number;
  quotation_count?: number;
  work_order_count?: number;
}

export async function listCustomers(
  params?: Record<string, any>,
): Promise<Customer[]> {
  const res = await api.get<{ count: number; results: Customer[] }>(
    "/api/customers/",
    params,
  );
  return extractResults(res);
}

export async function getCustomer(id: string): Promise<CustomerDetail> {
  const res = await api.get<{ data: CustomerDetail }>(`/api/customers/${id}/`);
  return res.data;
}

export async function getAccountReference(): Promise<CustomerDetail> {
  const res = await api.get<{ data }>(
    `/api/customers/generate-account-reference/`,
  );
  return res.data;
}

export async function createCustomer(data: CustomerPayload): Promise<Customer> {
  const res = await api.post<{ data: Customer }>(
    "/api/customers/create/",
    data,
  );
  return res.data;
}

export async function updateCustomer(
  id: string,
  data: CustomerPayload,
): Promise<Customer> {
  const res = await api.patch<{ data: Customer }>(
    `/api/customers/${id}/update/`,
    data,
  );
  return res.data;
}

export async function deleteCustomer(id: string): Promise<void> {
  await api.delete(`/api/customers/${id}/delete/`);
}

export async function getCustomerActivity(id: string): Promise<any[]> {
  const res = await api.get(`/api/customers/${id}/activity/`);
  return extractResults(res);
}
