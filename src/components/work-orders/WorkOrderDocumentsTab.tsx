import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listWorkOrderDocuments,
  addWorkOrderDocument,
  signDocument,
} from "@/services/workOrders";
import { uploadAndGetUrl } from "@/services/files";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Shield,
} from "lucide-react";

const DOC_TYPES: Record<string, { label: string; color: string }> = {
  rams: { label: "RAMS", color: "bg-primary/10 text-primary" },
  method_statement: {
    label: "Method Statement",
    color: "bg-accent/10 text-accent-foreground",
  },
  toolbox_talk: {
    label: "Toolbox Talk",
    color: "bg-orange-500/10 text-orange-600",
  },
  h_and_s_policy: {
    label: "H&S Policy",
    color: "bg-destructive/10 text-destructive",
  },
  other: { label: "Other", color: "bg-muted text-muted-foreground" },
};

interface Props {
  workOrderId: string;
  teamMemberUserIds: string[];
}

export function WorkOrderDocumentsTab({
  workOrderId,
  teamMemberUserIds,
}: Props) {
  const { user, isAdmin, isManagement } = useAuth();
  const queryClient = useQueryClient();
  const canManage = isAdmin || isManagement;

  const [uploadType, setUploadType] = useState("rams");
  const [uploading, setUploading] = useState(false);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const [signDoc, setSignDoc] = useState<any>(null);
  const [signatureName, setSignatureName] = useState("");

  // Fetch documents with signatures
  const { data: documents = [] } = useQuery({
    queryKey: ["wo-documents", workOrderId],
    queryFn: async () => {
      return await listWorkOrderDocuments(workOrderId);
    },
  });

  const { data: signatures = [] } = useQuery({
    queryKey: ["wo-doc-signatures", workOrderId],
    queryFn: async () => {
      if (documents.length === 0) return [];
      const res = await api.get<{ data: any[] }>(
        `/api/work-orders/${workOrderId}/documents/signatures/`,
      );
      return res.data || [];
    },
    enabled: documents.length > 0,
  });

  const { data: teamProfiles = [] } = useQuery({
    queryKey: ["wo-doc-team-profiles", teamMemberUserIds],
    queryFn: async () => {
      if (teamMemberUserIds.length === 0) return [];
      const res = await api.get<{ results: any[] }>("/api/users/", {
        ids: teamMemberUserIds.join(","),
      });
      return res.results || (res as any) || [];
    },
    enabled: teamMemberUserIds.length > 0,
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const fileUrl = await uploadAndGetUrl(file, "work-order-documents");
      await addWorkOrderDocument(workOrderId, {
        document_type: uploadType,
        file_url: fileUrl,
        name: file.name,
        uploaded_by: user.id,
      });
      toast.success("Document uploaded");
      queryClient.invalidateQueries({
        queryKey: ["wo-documents", workOrderId],
      });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const signMutation = useMutation({
    mutationFn: async () => {
      if (!signDoc || !user || !signatureName.trim())
        throw new Error("Enter your name to sign");
      await signDocument(signDoc.id, { signature_text: signatureName.trim() });
    },
    onSuccess: () => {
      toast.success("Document signed");
      setSignDoc(null);
      setSignatureName("");
      queryClient.invalidateQueries({
        queryKey: ["wo-doc-signatures", workOrderId],
      });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const getDocSignatures = (docId: string) =>
    signatures.filter((s) => s.document_id === docId);
  const getSignatureProgress = (docId: string) => {
    const docSigs = getDocSignatures(docId);
    const total = teamMemberUserIds.length;
    const signed = docSigs.filter((s) =>
      teamMemberUserIds.includes(s.user_id),
    ).length;
    return { signed, total };
  };

  const userHasSigned = (docId: string) =>
    signatures.some((s) => s.document_id === docId && s.user_id === user?.id);

  const isTeamMember = user ? teamMemberUserIds.includes(user.id) : false;

  return (
    <div className="space-y-4">
      {/* Upload area (admin/management only) */}
      {canManage && (
        <div className="flex items-center gap-3 p-3 rounded-lg border border-dashed bg-muted/30">
          <Select value={uploadType} onValueChange={setUploadType}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DOC_TYPES).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label
            htmlFor="doc-upload"
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground cursor-pointer hover:bg-primary/90 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading..." : "Upload Document"}
          </Label>
          <input
            id="doc-upload"
            type="file"
            accept=".pdf,.doc,.docx,.png,.jpg"
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
          />
        </div>
      )}

      {/* Documents list */}
      {documents.length > 0 ? (
        <div className="space-y-2">
          {documents.map((doc: any) => {
            const docType = DOC_TYPES[doc.document_type] || DOC_TYPES.other;
            const { signed, total } = getSignatureProgress(doc.id);
            const isExpanded = expandedDoc === doc.id;
            const allSigned = total > 0 && signed >= total;
            const docSigs = getDocSignatures(doc.id);
            const canSign = isTeamMember && !userHasSigned(doc.id);

            return (
              <div key={doc.id} className="rounded-lg border">
                <div
                  className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setExpandedDoc(isExpanded ? null : doc.id)}
                >
                  <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">
                        {doc.file_name || doc.name}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] px-1.5 py-0 border-0 ${docType.color}`}
                      >
                        {docType.label}
                      </Badge>
                      {doc.required && (
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 border-destructive/30 text-destructive"
                        >
                          Required
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(doc.created_at), "dd MMM yyyy")}
                      </span>
                      {total > 0 && (
                        <div className="flex items-center gap-1.5">
                          {allSigned ? (
                            <CheckCircle2 className="h-3 w-3 text-primary" />
                          ) : (
                            <Clock className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span
                            className={`text-xs font-medium ${allSigned ? "text-primary" : "text-muted-foreground"}`}
                          >
                            {signed}/{total} signed
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canSign && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSignDoc(doc);
                          setSignatureName("");
                        }}
                      >
                        <Shield className="h-3 w-3 mr-1" />
                        Sign
                      </Button>
                    )}
                    <a
                      href={doc.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View
                    </a>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t px-3 py-2 bg-muted/20">
                    {total > 0 && (
                      <div className="mb-2">
                        <Progress
                          value={total > 0 ? (signed / total) * 100 : 0}
                          className="h-1"
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      {teamProfiles.map((p: any) => {
                        const pId = p.user_id || p.id;
                        const sig = docSigs.find((s: any) => s.user_id === pId);
                        return (
                          <div
                            key={pId}
                            className="flex items-center gap-2 py-1"
                          >
                            {sig ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                            ) : (
                              <div className="h-3.5 w-3.5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                            )}
                            <span className="text-xs font-medium flex-1">
                              {p.full_name || p.name || p.email}
                            </span>
                            {sig && (
                              <span className="text-[10px] text-muted-foreground">
                                Signed{" "}
                                {format(
                                  new Date(sig.signed_at),
                                  "dd MMM HH:mm",
                                )}
                              </span>
                            )}
                          </div>
                        );
                      })}
                      {teamProfiles.length === 0 && (
                        <p className="text-xs text-muted-foreground py-2">
                          No team members assigned yet
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
          No documents attached yet.
          {canManage && (
            <p className="mt-1 text-xs">
              Upload RAMS, method statements, or toolbox talks above.
            </p>
          )}
        </div>
      )}

      {/* Sign Dialog */}
      <Dialog
        open={!!signDoc}
        onOpenChange={(open) => {
          if (!open) setSignDoc(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Sign Document
            </DialogTitle>
            <DialogDescription>
              Confirm you have read and understood this document by typing your
              full name below.
            </DialogDescription>
          </DialogHeader>
          {signDoc && (
            <div className="space-y-4">
              <div className="rounded-lg border p-3 bg-muted/30">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    {signDoc.file_name || signDoc.name}
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] px-1.5 py-0 border-0 ${DOC_TYPES[signDoc.document_type]?.color || ""}`}
                >
                  {DOC_TYPES[signDoc.document_type]?.label ||
                    signDoc.document_type}
                </Badge>
                <a
                  href={signDoc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs text-primary hover:underline mt-2"
                >
                  Open document to review →
                </a>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Your Full Name (as signature)</Label>
                <Input
                  value={signatureName}
                  onChange={(e) => setSignatureName(e.target.value)}
                  placeholder="Type your full name..."
                  className="text-sm"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                By signing, you confirm you have read and understood this
                document.
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSignDoc(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => signMutation.mutate()}
              disabled={signMutation.isPending || !signatureName.trim()}
            >
              <Shield className="h-3.5 w-3.5 mr-1" />
              Confirm & Sign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
