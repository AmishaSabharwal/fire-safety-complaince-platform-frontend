import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  listWorkOrderDocuments,
  addWorkOrderDocument,
  deleteWorkOrderDocument,
} from "@/services/workOrders";
import { uploadFile } from "@/services/files";
import {
  addBuildingSitePackDocument,
  listBuildingSitePackDocuments,
} from "@/services/buildings";
import { useAuth } from "@/hooks/useAuth";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export type SitePackRow = { key: string; label: string };

export const SITE_PACK_ROWS: SitePackRow[] = [
  { key: "programme_of_works", label: "Programme of Works" },
  { key: "notification_letters", label: "Notification letters" },
  { key: "appointments_confirmed", label: "Appointments confirmed" },
  { key: "rams", label: "RAMS" },
  { key: "job_sheet", label: "Job Sheet" },
  { key: "site_pack", label: "Site Pack" },
  { key: "asbestos_report", label: "Asbestos Report" },
  { key: "welfare_request", label: "Welfare Request incl. location" },
  { key: "code_of_conduct", label: "Code of Conduct" },
];

export const REQUIRED_START_JOB_SITE_PACK_ROWS = SITE_PACK_ROWS.filter(
  (row) => row.key !== "welfare_request",
);

export function normSitePackValue(value: any) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

export function matchSitePackRow(label: string, fileName: string) {
  const a = normSitePackValue(label);
  const b = normSitePackValue(fileName);
  return b === a || b.startsWith(`${a} -`) || b.includes(a);
}

function documentUrl(fileUrl: string) {
  const url = String(fileUrl || "").trim();
  if (!url) return "";
  if (/^(https?:|blob:|data:)/i.test(url)) return url;

  const cleanBaseUrl = API_BASE_URL.endsWith("/")
    ? API_BASE_URL.slice(0, -1)
    : API_BASE_URL;
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${cleanBaseUrl}${cleanPath}`;
}

interface Props {
  workOrderId: string;
  buildingId: string;
}

export function WorkOrderSitePacksTab({ workOrderId, buildingId }: Props) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<SitePackRow | null>(null);
  const [dialogMode, setDialogMode] = useState<"existing" | "upload">(
    "existing",
  );
  const { canCreate, hasRole } = useAuth();
  const canAddSitePack = canCreate("site_packs") || hasRole("site_team");

  const [selectedBuildingDocId, setSelectedBuildingDocId] =
    useState<string>("");
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["wo-site-packs", workOrderId],
    queryFn: async () => listWorkOrderDocuments(workOrderId),
    enabled: !!workOrderId,
  });

  const docsByRowKey = useMemo(() => {
    const map: Record<string, any | null> = {};
    for (const row of SITE_PACK_ROWS) {
      const matches = (documents as any[]).filter((d) =>
        matchSitePackRow(row.label, d?.file_name || d?.name || ""),
      );
      matches.sort((a, b) =>
        String(b?.created_at || "").localeCompare(String(a?.created_at || "")),
      );
      map[row.key] = matches[0] || null;
    }
    return map;
  }, [documents]);

  const resetDialogState = () => {
    setActiveRow(null);
    setDialogMode("existing");
    setSelectedBuildingDocId("");
    setPickedFile(null);
  };

  const openDialog = (row: SitePackRow) => {
    setActiveRow(row);
    setDialogMode("existing");
    setSelectedBuildingDocId("");
    setPickedFile(null);
    setUploadingKey(null);
    setDialogOpen(true);
  };

  const { data: buildingDocs = [] } = useQuery({
    queryKey: ["building-site-packs", buildingId, activeRow?.key],
    queryFn: async () => {
      if (!buildingId || !activeRow?.key) return [];
      return await listBuildingSitePackDocuments(buildingId, {
        key: activeRow.key,
      });
    },
    enabled: dialogOpen && !!buildingId && !!activeRow?.key,
    retry: 1,
  });

  const handleAdd = async () => {
    const row = activeRow;
    if (!row) return;

    setUploadingKey(row.key);
    try {
      let fileUrl: string | null = null;
      let displayName: string | null = null;

      if (dialogMode === "existing") {
        const selected = (buildingDocs as any[]).find(
          (d) => String(d.id) === String(selectedBuildingDocId),
        );
        if (!selected) throw new Error("Select a site pack");
        fileUrl = String(selected.file_url || "");
        displayName = String(
          selected.file_name || selected.label || "Site Pack",
        );
      } else {
        if (!pickedFile) throw new Error("Choose a file to upload");
        const uploaded = await uploadFile(pickedFile, "document");
        fileUrl = String((uploaded as any)?.file_url || "");
        displayName = `${row.label} - ${pickedFile.name}`;

        // Persist on building for reuse.
        if (buildingId) {
          await addBuildingSitePackDocument(buildingId, {
            key: row.key,
            label: row.label,
            file_name: displayName,
            file_url: fileUrl,
          });
        }
      }

      if (!fileUrl) throw new Error("Upload failed");

      const existing = docsByRowKey[row.key];
      if (existing?.id) {
        try {
          await deleteWorkOrderDocument(workOrderId, String(existing.id));
        } catch {
          // ignore; best-effort replace
        }
      }

      await addWorkOrderDocument(workOrderId, {
        document_type: "other",
        file_url: fileUrl,
        file_name: displayName || `${row.label}`,
      } as any);

      // If user picked from existing, still ensure it's present in the building library.
      if (dialogMode === "existing" && buildingId) {
        await addBuildingSitePackDocument(buildingId, {
          key: row.key,
          label: row.label,
          file_name: displayName || row.label,
          file_url: fileUrl,
        });
      }

      toast.success(`${row.label} saved`);
      setDialogOpen(false);
      queryClient.invalidateQueries({
        queryKey: ["wo-site-packs", workOrderId],
      });
      queryClient.invalidateQueries({
        queryKey: ["wo-documents", workOrderId],
      });
      queryClient.invalidateQueries({
        queryKey: ["building-site-packs", buildingId, row.key],
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to add site pack");
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="w-full">
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetDialogState();
        }}
      >
        <DialogContent className="w-[95vw] max-w-md p-0 overflow-hidden rounded-xl">
          <div className="p-5 border-b border-gray-200 flex items-center justify-between">
            <div className="text-lg font-semibold text-gray-900">
              Add Site Pack
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
              <button
                type="button"
                className={`py-2 text-sm font-semibold ${dialogMode === "existing" ? "bg-white text-gray-900" : "text-gray-600"}`}
                onClick={() => setDialogMode("existing")}
              >
                Choose existing
              </button>
              <button
                type="button"
                className={`py-2 text-sm font-semibold ${dialogMode === "upload" ? "bg-white text-gray-900" : "text-gray-600"}`}
                onClick={() => setDialogMode("upload")}
              >
                Upload new
              </button>
            </div>

            {dialogMode === "existing" ? (
              <div className="space-y-2">
                <Label className="text-xs text-gray-500">
                  Select Site Pack
                </Label>
                <Select
                  value={selectedBuildingDocId}
                  onValueChange={setSelectedBuildingDocId}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select Site Pack" />
                  </SelectTrigger>
                  <SelectContent>
                    {(buildingDocs as any[]).length === 0 ? (
                      <SelectItem value="__none__" disabled>
                        No saved documents
                      </SelectItem>
                    ) : (
                      (buildingDocs as any[]).map((d) => (
                        <SelectItem key={d.id} value={String(d.id)}>
                          {d.file_name || d.label || "Site Pack"}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label className="text-xs text-gray-500">Upload file</Label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={(e) => setPickedFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-gray-900 file:text-white hover:file:bg-gray-800"
                />
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                className="px-8"
                onClick={() => setDialogOpen(false)}
              >
                CLOSE
              </Button>
              <Button
                type="button"
                className="px-8 bg-gray-900 hover:bg-gray-800 text-white"
                onClick={handleAdd}
                disabled={!activeRow || uploadingKey === activeRow?.key}
              >
                ADD SITE PACK
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="rounded-lg border border-gray-200 overflow-hidden bg-white">
        <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-[10px] font-black text-gray-400 uppercase tracking-widest">
          <div className="col-span-6">Name</div>
          <div className="col-span-4">Document</div>
          {canAddSitePack && (
            <div className="col-span-2 text-right">Actions</div>
          )}
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-gray-500">Loading…</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {SITE_PACK_ROWS.map((row) => {
              const doc = docsByRowKey[row.key];
              const busy = uploadingKey === row.key;
              const reviewUrl = doc
                ? documentUrl(doc.review_url || doc.file_url)
                : "";
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-12 gap-2 px-4 py-3 items-center"
                >
                  <div className="col-span-6 text-sm font-medium text-gray-900">
                    {row.label}
                  </div>
                  <div className="col-span-4 min-w-0">
                    {reviewUrl ? (
                      <a
                        href={reviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-sm text-blue-600 hover:underline"
                        title={doc.file_name || doc.name}
                      >
                        {doc.file_name || doc.name || "Document"}
                      </a>
                    ) : (
                      <span className="text-sm text-gray-400">—</span>
                    )}
                  </div>
                  {canAddSitePack && (
                    <div className="col-span-2 flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        className="bg-gray-900 hover:bg-gray-800 text-white h-8 px-4 text-xs font-black"
                        disabled={busy}
                        onClick={() => openDialog(row)}
                      >
                        {doc ? "REPLACE" : "ADD"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
