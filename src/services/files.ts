import { api } from '@/lib/api';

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

export async function uploadFile(file: File, category?: string): Promise<UploadedFile> {
  const formData = new FormData();
  formData.append('file', file);
  if (category) formData.append('category', category);
  const res = await api.post<{ data: UploadedFile }>('/api/files/upload/', formData);
  return res.data;
}

export async function getPresignedUrl(filename: string, contentType: string, category?: string): Promise<{ url: string; key: string }> {
  const res = await api.post<{ data: { url: string; key: string } }>('/api/files/presigned-url/', {
    filename,
    content_type: contentType,
    category,
  });
  return res.data;
}

export async function deleteFile(id: string): Promise<void> {
  await api.delete(`/api/files/${id}/delete/`);
}

/**
 * Upload a file and return its public URL.
 * Upload a file and return its public URL for use in data fields.
 */
export async function uploadAndGetUrl(file: File, category?: string): Promise<string> {
  const uploaded = await uploadFile(file, category);
  return uploaded.file_url;
}
