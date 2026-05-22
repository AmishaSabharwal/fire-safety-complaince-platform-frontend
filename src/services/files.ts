import { api } from "@/lib/api";

export interface UploadedFile {
  id: string;
  file_url: string;
  original_name: string;
  file_size: number;
  content_type: string;
  category: string;
  uploaded_by: string | null;
  created_at: string;
}

export async function uploadFile(
  file: File,
  category?: string,
): Promise<UploadedFile> {
  const formData = new FormData();
  formData.append("file", file);
  const normalizedCategory = normalizeFileCategory(category);
  if (normalizedCategory) formData.append("category", normalizedCategory);
  const res = await api.post<{ data: UploadedFile }>(
    "/api/files/upload/",
    formData,
  );
  return res.data;
}

export async function getPresignedUrl(
  filename: string,
  contentType: string,
  category?: string,
): Promise<{ url: string; key: string }> {
  const res = await api.post<{ data: { url: string; key: string } }>(
    "/api/files/presigned-url/",
    {
      filename,
      content_type: contentType,
      category: normalizeFileCategory(category),
    },
  );
  return res.data;
}

export async function deleteFile(id: string): Promise<void> {
  await api.patch(`/api/files/${id}/delete/`);
}

/**
 * Upload a file and return its public URL.
 * Upload a file and return its public URL for use in data fields.
 */
export async function uploadAndGetUrl(
  file: File,
  category?: string,
): Promise<any> {
  const uploaded = await uploadFile(file, category);
  return uploaded;
}

const ALLOWED_FILE_CATEGORIES = new Set([
  "floor_plan",
  "survey_photo",
  "part_image",
  "asset_image",
  "document",
  "avatar",
  "logo",
  "other",
]);

function normalizeFileCategory(category?: string) {
  const raw = String(category || "").trim();
  if (!raw) return undefined;
  if (ALLOWED_FILE_CATEGORIES.has(raw)) return raw;

  const simple = raw.toLowerCase().replace(/-/g, "_");
  if (ALLOWED_FILE_CATEGORIES.has(simple)) return simple;

  const legacyMap: Record<string, string> = {
    survey_photos: "survey_photo",
    survey_photoes: "survey_photo",
    "survey-photos": "survey_photo",
    part_images: "part_image",
    "part-images": "part_image",
    asset_images: "asset_image",
    "asset-images": "asset_image",
    work_order_documents: "document",
    "work-order-documents": "document",
    documents: "document",
  };

  if (legacyMap[raw]) return legacyMap[raw];
  if (legacyMap[simple]) return legacyMap[simple];

  if (simple.endsWith("s")) {
    const singular = simple.slice(0, -1);
    if (ALLOWED_FILE_CATEGORIES.has(singular)) return singular;
  }

  return simple;
}
