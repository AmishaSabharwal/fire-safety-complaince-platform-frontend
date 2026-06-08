import { api, extractResults } from "@/lib/api";

export interface BuildingSurvey {
  id: string;
  building: string;
  building_name?: string;
  customer_name?: string;
  surveyor_id: string | null;
  surveyor_name?: string | null;
  survey_date: string;
  status: string;
  notes: string | null;
  progress_percentage?: number;
  total_assets?: number;
  surveyed_assets?: number;
  defect_count?: number;
  created_at: string;
  updated_at: string;
}

export interface BuildingSurveyDetail extends BuildingSurvey {
  floors?: any[];
  defect_stats?: any;
}

export interface Survey {
  id: string;
  building_survey: string;
  asset: string;
  asset_name?: string;
  asset_type?: string;
  status: string;
  surveyor: string | null;
  inspection_data: any;
  gap_measurements: any;
  checklist_data: any;
  overall_condition: string | null;
  overall_notes?: string | null;
  notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SurveyDefect {
  id: string;
  survey: string;
  defect_library_id: string;
  defect_name?: string;
  severity?: string;
  component: string | null;
  notes: string | null;
  created_at: string;
}

export interface SurveyPhoto {
  id: string;
  survey: string;
  photo_url: string;
  caption: string | null;
  component: string | null;
  taken_at: string | null;
  created_at: string;
}

export interface AiSurveyResult {
  id: number;
  checklist_item: string;
  rectification: string[];
  sor: any[];
  image_url?: string | null;
  created_at: string;
}

// Building Surveys
export async function listBuildingSurveys(
  params?: Record<string, any>,
): Promise<BuildingSurvey[]> {
  const res = await api.get<{ count: number; results: BuildingSurvey[] }>(
    "/api/building-surveys/list/",
    params,
  );
  return extractResults(res);
}

export async function listBuildingSurveysPaginated(
  params?: Record<string, any>,
): Promise<{ count: number; results: BuildingSurvey[] }> {
  const res = await api.get<{
    data: { count: number; results: BuildingSurvey[] };
  }>("/api/building-surveys/list/", params);
  // DRF with StandardResultsPagination + CustomAPIView wrapper returns the paginated data inside res.data (or res.data.data).
  // Assuming our frontend api.ts unwraps the top-level 'data' envelope in interceptors,
  // the 'res' here might already be { count, results, next, previous }.
  // Let's return res.data if it's there, else res.
  return res.data?.results ? res.data : (res as any);
}

export async function getBuildingSurvey(
  id: string,
): Promise<BuildingSurveyDetail> {
  const res = await api.get<{ data: BuildingSurveyDetail }>(
    `/api/building-surveys/${id}/`,
  );
  return res.data;
}

export async function createBuildingSurvey(data: any): Promise<BuildingSurvey> {
  const res = await api.post<{ data: BuildingSurvey }>(
    "/api/building-surveys/",
    data,
  );
  return res.data;
}
export async function updateBuildingSurveyStatus(
  id: string,
  statusValue: string,
  extra?: { signature?: string },
): Promise<BuildingSurvey> {
  const res = await api.patch<{ data: BuildingSurvey }>(
    `/api/building-surveys/${id}/status/`,
    {
      status: statusValue,
      ...extra,
    },
  );
  return res.data;
}

export async function getBuildingSurveyReport(id: string): Promise<any> {
  const res = await api.get<{ data: any }>(
    `/api/building-surveys/${id}/report/`,
  );
  return res.data;
}

export async function downloadBuildingSurveyReportXlsx(
  id: string,
): Promise<void> {
  const { blob, filename } = await api.getBlob(
    `/api/reports/surveys/?building_id=${id}&export_format=xlsx`,
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `Survey_Report_${id}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  // Delay revocation to avoid interrupting the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function generateQuotationFromSurvey(
  buildingSurveyId: string,
): Promise<any> {
  const res = await api.post<{ data: any }>(
    `/api/building-surveys/${buildingSurveyId}/generate-quotation/`,
  );
  return res.data;
}

// Asset Surveys
export async function listAssetSurveys(
  params?: Record<string, any>,
): Promise<Survey[]> {
  const res = await api.get<{ count: number; results: Survey[] }>(
    "/api/asset-surveys/list/",
    params,
  );
  return extractResults(res);
}

export async function getSurvey(id: string): Promise<Survey> {
  const res = await api.get<{ data: Survey }>(`/api/surveys/${id}/`);
  return res.data;
}

export async function submitSurvey(id: string, data: any): Promise<Survey> {
  const res = await api.put<{ data: Survey }>(
    `/api/surveys/${id}/submit/`,
    data,
  );
  return res.data;
}

export async function updateSurveyDraft(
  id: string,
  data: any,
): Promise<Survey> {
  const res = await api.patch<{ data: Survey }>(`/api/surveys/${id}/`, data);
  return res.data;
}
export async function reviewSurvey(
  id: string,
  data: { status: string; review_notes?: string },
): Promise<Survey> {
  const res = await api.patch<{ data: Survey }>(
    `/api/surveys/${id}/review/`,
    data,
  );
  return res.data;
}

export async function autoFillSurvey(id: string): Promise<any> {
  const res = await api.get<{ data: any }>(`/api/surveys/${id}/auto-fill/`);
  return res.data;
}

// Survey Defects
export async function addSurveyDefects(
  surveyId: string,
  defectIds: string[],
  notes?: string,
): Promise<SurveyDefect[]> {
  const created = await Promise.all(
    defectIds.map(async (defectId) => {
      const res = await api.post<{ data: SurveyDefect }>(
        `/api/surveys/${surveyId}/defects/`,
        {
          defect: defectId,
          notes: notes || null,
        },
      );
      return res.data;
    }),
  );
  return created;
}

export async function removeSurveyDefect(
  surveyId: string,
  defectId: string,
): Promise<void> {
  await api.delete(`/api/surveys/${surveyId}/defects/${defectId}/`);
}

// Survey Photos
export async function uploadSurveyPhoto(
  surveyId: string,
  data: Partial<SurveyPhoto>,
): Promise<SurveyPhoto> {
  const res = await api.post<{ data: SurveyPhoto }>(
    `/api/surveys/${surveyId}/photos/`,
    data,
  );
  return res.data;
}

export async function listSurveyPhotos(
  surveyId: string,
): Promise<SurveyPhoto[]> {
  const res = await api.get<{ data: SurveyPhoto[] }>(
    `/api/surveys/${surveyId}/photos/list/`,
  );
  return res.data;
}

export async function deleteSurveyPhoto(photoId: string): Promise<void> {
  await api.delete(`/api/surveys/photos/${photoId}/`);
}

export async function getDefectAnalysis(
  surveyId: string,
  file: File,
  checklistItem: string,
): Promise<any> {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("checklist_item", checklistItem);

  const res = await api.post(`/api/ai/survey_analyzer/${surveyId}/`, formData);

  return res.data;
}

export async function getSorAnalysis(
  surveyId: string,
  checklistItem: string,
  rectifications: string[],
  imageUrl?: string,
): Promise<any> {
  const formData = new FormData();
  formData.append("checklist_item", checklistItem);
  formData.append("rectifications", JSON.stringify(rectifications));
  if (
    imageUrl !== undefined &&
    imageUrl !== null &&
    String(imageUrl).trim() !== ""
  ) {
    formData.append("image_url", imageUrl);
  }

  const res = await api.post(`/api/ai/sor_analyzer/${surveyId}/`, formData);

  return res.data;
}

export async function saveAiSurveyResults(
  surveyId: string,
  payload: any,
): Promise<{ ids: number[] }> {
  const res = await api.post<{ data: { ids: number[] } }>(
    `/api/ai/survey_analyzer/${surveyId}/save/`,
    payload,
  );

  return res.data;
}

export async function fetchAiSurveyResults(
  surveyId: string,
): Promise<AiSurveyResult[]> {
  const res = await api.get<{ data: AiSurveyResult[] }>(
    `/api/ai/survey_analyzer/${surveyId}/list/`,
  );

  return res.data;
}

export async function downloadBuildingSurveyReportPdf(
  id: string,
): Promise<void> {
  const { blob, filename } = await api.getBlob(
    `/api/reports/surveys/${id}/pdf/`,
  );

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `Survey_Report_${id}.pdf`;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
