const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

interface TokenPair {
  access: string;
  refresh: string;
}

interface ApiResponse<T = any> {
  status: string;
  message: string;
  data: T;
}

interface PaginatedResponse<T = any> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

type BlobResponse = {
  blob: Blob;
  filename: string | null;
  contentType: string | null;
};

// Token storage
const TOKEN_KEY = "fire_safety_tokens";

export function getTokens(): TokenPair | null {
  const raw = localStorage.getItem(TOKEN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setTokens(tokens: TokenPair): void {
  localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// Refresh token logic
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const tokens = getTokens();
  if (!tokens?.refresh) return null;

  // Deduplicate concurrent refresh requests
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: tokens.refresh }),
      });

      if (!res.ok) {
        clearTokens();
        return null;
      }

      const data = await res.json();
      const newAccess = data.data?.access || data.access;
      const newRefresh = data.data?.refresh || data.refresh || tokens.refresh;

      if (newAccess) {
        setTokens({ access: newAccess, refresh: newRefresh });
        return newAccess;
      }
      clearTokens();
      return null;
    } catch {
      clearTokens();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Core fetch wrapper
async function request<T = any>(
  endpoint: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const tokens = getTokens();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  // Don't set Content-Type for FormData (browser sets boundary automatically)
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }

  if (tokens?.access) {
    headers["Authorization"] = `Bearer ${tokens.access}`;
  }

  const cleanBaseUrl = API_BASE_URL.endsWith("/")
    ? API_BASE_URL.slice(0, -1)
    : API_BASE_URL;
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${cleanBaseUrl}${cleanEndpoint}`;

  const res = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 - try refresh
  if (res.status === 401 && retry && tokens?.refresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return request<T>(endpoint, options, false);
    }
    // Refresh failed - redirect to login
    clearTokens();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    const message =
      errorBody.message || errorBody.detail || `Request failed (${res.status})`;
    const error = new Error(message) as any;
    error.status = res.status;
    error.data = errorBody.data || errorBody;
    throw error;
  }

  // Handle 204 No Content
  if (res.status === 204) {
    return {} as T;
  }

  return res.json();
}

function getFilenameFromContentDisposition(
  contentDisposition: string | null,
): string | null {
  if (!contentDisposition) return null;

  // RFC 5987 style: filename*=UTF-8''encoded.ext
  const filenameStarMatch = contentDisposition.match(
    /filename\*\s*=\s*([^;]+)/i,
  );
  if (filenameStarMatch?.[1]) {
    const raw = filenameStarMatch[1]
      .trim()
      .replace(/^UTF-8''/i, "")
      .replace(/^"|"$/g, "");
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  const filenameMatch = contentDisposition.match(/filename\s*=\s*([^;]+)/i);
  if (filenameMatch?.[1]) {
    return filenameMatch[1].trim().replace(/^"|"$/g, "");
  }

  return null;
}

async function requestBlob(
  endpoint: string,
  options: RequestInit = {},
  retry = true,
): Promise<BlobResponse> {
  const tokens = getTokens();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  if (tokens?.access) {
    headers["Authorization"] = `Bearer ${tokens.access}`;
  }

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint}`;

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401 && retry && tokens?.refresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return requestBlob(endpoint, options, false);
    }
    clearTokens();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    const message =
      errorBody.message || errorBody.detail || `Request failed (${res.status})`;
    const error = new Error(message) as any;
    error.status = res.status;
    error.data = errorBody.data || errorBody;
    throw error;
  }

  const blob = await res.blob();
  const filename = getFilenameFromContentDisposition(
    res.headers.get("Content-Disposition"),
  );

  return {
    blob,
    filename,
    contentType: res.headers.get("Content-Type"),
  };
}

// Public API methods
export const api = {
  get<T = any>(endpoint: string, params?: Record<string, any>): Promise<T> {
    let url = endpoint;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;

        // Support repeated query params: ?status=a&status=b
        if (Array.isArray(value)) {
          value.forEach((v) => {
            if (v === undefined || v === null || v === "") return;
            searchParams.append(key, String(v));
          });
          return;
        }

        searchParams.append(key, String(value));
      });
      const qs = searchParams.toString();
      if (qs) url += (url.includes("?") ? "&" : "?") + qs;
    }
    return request<T>(url, { method: "GET" });
  },

  getBlob(
    endpoint: string,
    params?: Record<string, any>,
  ): Promise<BlobResponse> {
    let url = endpoint;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;

        if (Array.isArray(value)) {
          value.forEach((v) => {
            if (v === undefined || v === null || v === "") return;
            searchParams.append(key, String(v));
          });
          return;
        }

        searchParams.append(key, String(value));
      });
      const qs = searchParams.toString();
      if (qs) url += (url.includes("?") ? "&" : "?") + qs;
    }
    return requestBlob(url, { method: "GET" });
  },

  post<T = any>(endpoint: string, data?: any): Promise<T> {
    const body = data instanceof FormData ? data : JSON.stringify(data);
    return request<T>(endpoint, { method: "POST", body });
  },

  put<T = any>(endpoint: string, data?: any): Promise<T> {
    const body = data instanceof FormData ? data : JSON.stringify(data);
    return request<T>(endpoint, { method: "PUT", body });
  },

  patch<T = any>(endpoint: string, data?: any): Promise<T> {
    const body = data instanceof FormData ? data : JSON.stringify(data);
    return request<T>(endpoint, { method: "PATCH", body });
  },

  delete<T = any>(endpoint: string): Promise<T> {
    return request<T>(endpoint, { method: "DELETE" });
  },

  /**
   * Upload file using FormData
   */
  upload<T = any>(
    endpoint: string,
    file: File,
    fieldName = "file",
    extraFields?: Record<string, string>,
  ): Promise<T> {
    const formData = new FormData();
    formData.append(fieldName, file);
    if (extraFields) {
      Object.entries(extraFields).forEach(([k, v]) => formData.append(k, v));
    }
    return request<T>(endpoint, { method: "POST", body: formData });
  },
};

// Helper to extract data from wrapped API responses
export function unwrap<T>(response: ApiResponse<T>): T {
  return response.data;
}

// Helper to extract results from paginated responses
export function unwrapList<T>(response: PaginatedResponse<T>): T[] {
  return response.results;
}

/**
 * Extract an array of results from any API response shape.
 * Handles: { results: [...] }, { data: { results: [...] } }, { data: [...] }, or [...]
 */
export function extractResults<T = any>(res: any): T[] {
  if (Array.isArray(res)) return res;
  if (res?.results && Array.isArray(res.results)) return res.results;
  if (res?.data?.results && Array.isArray(res.data.results))
    return res.data.results;
  if (res?.data && Array.isArray(res.data)) return res.data;
  return [];
}

/**
 * Extract a single data object from any API response shape.
 * Handles: { data: {...} }, { data: { data: {...} } }, or {...} directly.
 */
export function extractData<T = any>(res: any): T {
  if (res?.data?.data) return res.data.data;
  if (res?.data) return res.data;
  return res;
}

export type { ApiResponse, PaginatedResponse, TokenPair, BlobResponse };
