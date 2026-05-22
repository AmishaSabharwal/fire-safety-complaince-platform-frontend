import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getPart,
  updatePart,
  listPartImages,
  addPartImage,
  deletePartImage,
  listPartVersions,
  createPartVersion,
  listPartComponents,
  type Part,
  type PartComponent,
  type PartImage,
  type PartVersion,
} from "@/services/parts";
import { uploadAndGetUrl } from "@/services/files";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Loader2,
  ArrowLeft,
  FileText,
  Download,
  Plus,
  History,
  Upload,
  Trash2,
  Package,
  File,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { PartDialog } from "@/components/parts/PartDialog";

import sampleDoorCloser from "@/assets/sample-door-closer.jpg";
import sampleSeal from "@/assets/sample-seal.jpg";
import sampleHinge from "@/assets/sample-hinge.jpg";
import sampleFireDoor from "@/assets/sample-fire-door.jpg";

const SAMPLE_IMAGES: Record<string, { src: string; caption: string }[]> = {
  door_closer: [
    { src: sampleDoorCloser, caption: "Concealed door closer mechanism" },
  ],
  seal: [{ src: sampleSeal, caption: "Intumescent seal strip" }],
  hinge: [{ src: sampleHinge, caption: "Ball bearing fire-rated hinge" }],
};

const DOC_TYPES = [
  { value: "spec_sheet", label: "Spec Sheet" },
  { value: "installation_guide", label: "Installation Guide" },
  { value: "datasheet", label: "Datasheet" },
  { value: "certificate", label: "Certificate" },
  { value: "test_report", label: "Test Report" },
  { value: "other", label: "Other" },
];

const categoryLabel = (cat: string) =>
  cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

type PartDocumentField =
  | "spec_doc_url"
  | "installation_guide_url"
  | "datasheet_url";

type PartDocumentUpdate = Partial<Record<PartDocumentField, string | null>>;

type DisplayImage = {
  id: string;
  src: string;
  caption: string;
  isUploaded: boolean;
};

type PartComponentWithDetails = PartComponent & {
  child_part_id?: string | null;
  parts_library?: Partial<Part> | null;
};

const getErrorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong";

const PartDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin, isManagement } = useAuth();
  const canManage = isAdmin || isManagement;
  const [editOpen, setEditOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [versionLabel, setVersionLabel] = useState("");
  const [changeSummary, setChangeSummary] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // ── Data queries ──
  const { data: part, isLoading } = useQuery({
    queryKey: ["part-detail", id],
    queryFn: () => getPart(id!),
    enabled: !!id,
  });

  const { data: images, refetch: refetchImages } = useQuery({
    queryKey: ["part-images", id],
    queryFn: () => listPartImages(id!),
    enabled: !!id,
  });

  const { data: childParts } = useQuery({
    queryKey: ["part-children", id],
    queryFn: () => listPartComponents(id!),
    enabled: !!id && !!part?.is_assembly,
  });

  const { data: versions } = useQuery({
    queryKey: ["part-versions", id],
    queryFn: () => listPartVersions(id!),
    enabled: !!id,
  });

  // ── Mutations ──
  const addVersion = useMutation({
    mutationFn: async () => {
      await createPartVersion(id!, {
        version_label: versionLabel,
        change_summary: changeSummary,
        spec_doc_url: part?.spec_doc_url,
      });
      await updatePart(id!, { current_version: versionLabel });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["part-detail", id] });
      queryClient.invalidateQueries({ queryKey: ["part-versions", id] });
      setVersionOpen(false);
      setVersionLabel("");
      setChangeSummary("");
      toast({ title: "Version recorded" });
    },
  });

  // ── Upload handlers ──
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImage(true);
    try {
      for (const file of Array.from(files)) {
        const imageUrl = await uploadAndGetUrl(file, "part-images");
        await addPartImage(id!, {
          image_url: imageUrl,
          caption: file.name.replace(/\.[^/.]+$/, ""),
        });
      }
      refetchImages();
      toast({ title: "Images uploaded" });
    } catch (err: unknown) {
      toast({
        title: "Upload failed",
        description: getErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: PartDocumentField,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const folder = field.replace("_url", "");
      const fileUrl = await uploadAndGetUrl(file, folder);
      const update: PartDocumentUpdate = { [field]: fileUrl };
      await updatePart(id!, update);
      queryClient.invalidateQueries({ queryKey: ["part-detail", id] });
      toast({ title: "Document uploaded", description: file.name });
    } catch (err: unknown) {
      toast({
        title: "Upload failed",
        description: getErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    try {
      await deletePartImage(id!, imageId);
      refetchImages();
      setSelectedImage(null);
    } catch (err: unknown) {
      toast({
        title: "Error",
        description: getErrorMessage(err),
        variant: "destructive",
      });
    }
  };

  const removeDoc = async (field: PartDocumentField) => {
    try {
      const update: PartDocumentUpdate = { [field]: null };
      await updatePart(id!, update);
      queryClient.invalidateQueries({ queryKey: ["part-detail", id] });
    } catch (err: unknown) {
      toast({
        title: "Error",
        description: getErrorMessage(err),
        variant: "destructive",
      });
    }
  };

  // ── Loading / not found ──
  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }
  if (!part) {
    return (
      <AppLayout>
        <div className="text-center py-12 text-muted-foreground">
          Part not found
        </div>
      </AppLayout>
    );
  }

  // ── Derived data ──
  const safeImages: PartImage[] = Array.isArray(images) ? images : [];
  const safeVersions: PartVersion[] = Array.isArray(versions) ? versions : [];
  const safeChildParts: PartComponentWithDetails[] = Array.isArray(childParts)
    ? childParts
    : [];

  const displayImages: DisplayImage[] =
    safeImages.length > 0
      ? safeImages.map((img) => ({
          id: img.id,
          src: img.image_url,
          caption: img.caption || "Product image",
          isUploaded: true,
        }))
      : (
          SAMPLE_IMAGES[part.category] || [
            { src: sampleFireDoor, caption: "Product image" },
          ]
        ).map((img, i) => ({
          id: `sample-${i}`,
          src: img.src,
          caption: img.caption,
          isUploaded: false,
        }));

  const docSlots = [
    {
      label: "Spec Sheet",
      field: "spec_doc_url" as const,
      url: part.spec_doc_url,
      icon: "📄",
    },
    {
      label: "Installation Guide",
      field: "installation_guide_url" as const,
      url: part.installation_guide_url,
      icon: "🔧",
    },
    {
      label: "Datasheet",
      field: "datasheet_url" as const,
      url: part.datasheet_url,
      icon: "📊",
    },
  ];

  const activeImage = selectedImage || displayImages[0]?.src;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/parts")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold">{part.part_name}</h1>
              {part.is_assembly && <Badge variant="outline">Assembly</Badge>}
              <Badge
                variant={
                  part.status === "active"
                    ? "default"
                    : part.status === "discontinued"
                      ? "destructive"
                      : "secondary"
                }
                className="capitalize"
              >
                {part.status}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {part.manufacturer} {part.part_number && `• ${part.part_number}`}
            </p>
          </div>
          {canManage && (
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              Edit Part
            </Button>
          )}
        </div>

        {/* ── Main layout: Image + Details side by side ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Image gallery */}
          <div className="space-y-3">
            <div className="rounded-lg border overflow-hidden bg-muted/30 aspect-[4/3] flex items-center justify-center">
              <img
                src={activeImage}
                alt="Product"
                className="max-h-full max-w-full object-contain"
                loading="lazy"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {displayImages.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img.src)}
                  className={`rounded-lg border overflow-hidden h-16 w-16 shrink-0 flex items-center justify-center bg-muted/30 hover:ring-2 hover:ring-primary transition-all ${activeImage === img.src ? "ring-2 ring-primary" : ""}`}
                >
                  <img
                    src={img.src}
                    alt={img.caption}
                    className="max-h-full max-w-full object-contain"
                    loading="lazy"
                  />
                </button>
              ))}
              {canManage && (
                <label className="rounded-lg border border-dashed h-16 w-16 shrink-0 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary cursor-pointer transition-colors">
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                  />
                </label>
              )}
            </div>
            {/* Delete button for uploaded images */}
            {canManage &&
              displayImages.some(
                (img) => img.isUploaded && img.src === activeImage,
              ) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => {
                    const img = displayImages.find(
                      (i) => i.src === activeImage && i.isUploaded,
                    );
                    if (img) handleDeleteImage(img.id);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove Photo
                </Button>
              )}
          </div>

          {/* Right: Details card */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Specifications</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                {[
                  ["Category", categoryLabel(part.category || "other")],
                  ["Version", part.current_version],
                  ["Fire Rating", part.fire_rating],
                  ["Certification", part.certification_number],
                  ...(part.is_assembly
                    ? [["Asset Type", categoryLabel(part.asset_type || "")]]
                    : []),
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-sm font-medium capitalize">
                      {(value as string) || "—"}
                    </p>
                  </div>
                ))}
                {part.description && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">Description</p>
                    <p className="text-sm">{part.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Version History (compact) */}
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-base">Version History</CardTitle>
                {canManage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setVersionOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {safeVersions.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">
                    No versions recorded
                  </p>
                ) : (
                  <div className="relative pl-6 space-y-3">
                    <div className="absolute left-2 top-1 bottom-1 w-0.5 bg-border" />
                    {safeVersions.slice(0, 5).map((v) => (
                      <div key={v.id} className="relative">
                        <div className="absolute -left-[17px] top-1 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {v.version_label}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {v.effective_date
                              ? format(new Date(v.effective_date), "d MMM yyyy")
                              : "No date"}
                          </span>
                        </div>
                        {v.change_summary && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {v.change_summary}
                          </p>
                        )}
                      </div>
                    ))}
                    {safeVersions.length > 5 && (
                      <p className="text-xs text-muted-foreground">
                        +{safeVersions.length - 5} more
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ── Documents Section ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" /> Documents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {docSlots.map((slot) => (
                <div
                  key={slot.field}
                  className="rounded-lg border p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <File className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{slot.label}</span>
                  </div>
                  {slot.url ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-xs truncate flex-1">
                          {slot.url.split("/").pop()}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          asChild
                        >
                          <a
                            href={slot.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="h-3.5 w-3.5 mr-1" /> View
                          </a>
                        </Button>
                        {canManage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => removeDoc(slot.field)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {canManage ? (
                        <label className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-muted-foreground hover:text-foreground hover:border-primary cursor-pointer transition-colors">
                          {uploadingDoc ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <Upload className="h-5 w-5" />
                          )}
                          <span className="text-xs">
                            {uploadingDoc ? "Uploading..." : "Upload PDF"}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.doc,.docx,.xls,.xlsx"
                            onChange={(e) => handleDocUpload(e, slot.field)}
                            disabled={uploadingDoc}
                          />
                        </label>
                      ) : (
                        <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
                          No file uploaded
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Sub-Components (for assemblies) ── */}
        {part.is_assembly && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" /> Sub-Components (
                {childParts?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {safeChildParts.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No sub-components linked
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {safeChildParts.map((cp) => {
                    const child: Partial<Part> = cp.parts_library || {
                      id: cp.child_part,
                      part_name: cp.child_part_name,
                    };
                    const childId = cp.child_part_id || cp.child_part;
                    const childName = child.part_name || cp.child_part_name;
                    return (
                      <div
                        key={childId}
                        className="flex items-center justify-between p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() =>
                          navigate(`/parts/${child.id || childId}`)
                        }
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {childName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {[
                              categoryLabel(child.category || "other"),
                              child.manufacturer,
                              child.fire_rating,
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className="shrink-0 ml-2 text-xs"
                        >
                          {categoryLabel(child.category || "other")}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Dialogs ── */}
      <PartDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        part={part}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["part-detail", id] });
          setEditOpen(false);
        }}
      />

      <Dialog open={versionOpen} onOpenChange={setVersionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Specification Change</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Version Label</Label>
              <Input
                placeholder="e.g. v2.1"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
              />
            </div>
            <div>
              <Label>Change Summary</Label>
              <Textarea
                placeholder="What changed in this version?"
                value={changeSummary}
                onChange={(e) => setChangeSummary(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVersionOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => addVersion.mutate()}
              disabled={!versionLabel || addVersion.isPending}
            >
              {addVersion.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Save Version
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default PartDetail;
