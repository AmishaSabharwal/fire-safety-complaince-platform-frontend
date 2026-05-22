export type SubFormTemplateField = {
  fieldKey: string;
  label: string;
  fieldType: string;
  required: boolean;
  sectionName: string;
  options?: string[];
};

export type SubFormTemplate = {
  id: string;
  name: string;
  createdAt: string;
  assetType?: string;
  fields: SubFormTemplateField[];
  order: string[];
};

const STORAGE_KEY = "fireops_subforms_v1";

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function listSubFormTemplates(): SubFormTemplate[] {
  if (typeof window === "undefined") return [];
  const parsed = safeParse<{ templates: SubFormTemplate[] }>(
    window.localStorage.getItem(STORAGE_KEY),
  );
  const templates = parsed?.templates;
  return Array.isArray(templates) ? templates : [];
}

export function getSubFormTemplate(
  idOrName: string,
): SubFormTemplate | undefined {
  const key = String(idOrName || "").trim();
  if (!key) return undefined;
  const templates = listSubFormTemplates();
  return (
    templates.find((t) => t.id === key) || templates.find((t) => t.name === key)
  );
}

export function upsertSubFormTemplate(
  template: SubFormTemplate,
): SubFormTemplate[] {
  if (typeof window === "undefined") return [];
  const existing = listSubFormTemplates();
  const next = [template, ...existing.filter((t) => t.id !== template.id)];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ templates: next }));
  return next;
}

export function isSubFormNameTaken(name: string, excludeId?: string): boolean {
  const n = String(name || "")
    .trim()
    .toLowerCase();
  if (!n) return false;
  return listSubFormTemplates().some((t) => {
    if (excludeId && t.id === excludeId) return false;
    return (
      String(t.name || "")
        .trim()
        .toLowerCase() === n
    );
  });
}

export function makeSubFormId(name: string) {
  const base =
    String(name || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "subform";
  return `${base}-${Date.now()}`;
}
