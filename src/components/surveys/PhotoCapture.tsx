import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { uploadAndGetUrl } from "@/services/files";
import { uploadSurveyPhoto, deleteSurveyPhoto, SurveyPhoto } from "@/services/surveys";
import { Camera, Upload, Trash2, Loader2, Image, X, ZoomIn } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PhotoCaptureProps {
  surveyId: string;
  photos: SurveyPhoto[];
  disabled?: boolean;
}

const componentOptions = [
  "Door Leaf",
  "Frame Assembly",
  "Hinges",
  "Smoke Seals",
  "Door Closer",
  "Glass Panel",
  "Locks & Handles",
  "Signage",
  "Overall",
  "Other",
];

export const PhotoCapture = ({
  surveyId,
  photos,
  disabled,
}: PhotoCaptureProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  
  const [uploading, setUploading] = useState(false);
  const [captionDialogOpen, setCaptionDialogOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [component, setComponent] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState<SurveyPhoto | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Create preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setPendingFile(file);
    setCaptionDialogOpen(true);
    
    // Reset input
    e.target.value = "";
  };

  const uploadPhoto = async () => {
    if (!pendingFile) return;

    setUploading(true);
    try {
      // Upload the file and get its URL
      const res = await uploadAndGetUrl(pendingFile, 'survey_photo');
      const photoUrl = res.file_url;

      // Create the survey photo record
      await uploadSurveyPhoto(surveyId, {
        photo_url: photoUrl,
        caption: caption || null,
        component: component || null,
      });

      queryClient.invalidateQueries({ queryKey: ["survey-photos", surveyId] });
      toast({ title: "Photo uploaded" });

      // Reset state
      setCaptionDialogOpen(false);
      setPendingFile(null);
      setCaption("");
      setComponent("");
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const deletePhotoMutation = useMutation({
    mutationFn: async (photo: SurveyPhoto) => {
      await deleteSurveyPhoto(photo.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey-photos", surveyId] });
      toast({ title: "Photo deleted" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete photo",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Camera className="h-4 w-4" />
              Photo Evidence
            </CardTitle>
            {!disabled && (
              <div className="flex gap-2">
                <input
                  type="file"
                  ref={cameraInputRef}
                  className="hidden"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelect}
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileSelect}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Camera</span>
                </Button>
                <Button
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Upload</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {photos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Image className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No photos captured</p>
              {!disabled && (
                <p className="text-xs mt-1">
                  Use the camera or upload photos as evidence
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative group aspect-square rounded-lg overflow-hidden border bg-muted"
                >
                  <img
                    src={photo.photo_url}
                    alt={photo.caption || "Survey photo"}
                    className="w-full h-full object-cover"
                    onClick={() => setViewingPhoto(photo)}
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <Button
                      size="icon"
                      variant="secondary"
                      className="h-8 w-8 mr-2"
                      onClick={() => setViewingPhoto(photo)}
                    >
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                    {!disabled && (
                      <Button
                        size="icon"
                        variant="destructive"
                        className="h-8 w-8"
                        onClick={() => deletePhotoMutation.mutate(photo)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {photo.component && (
                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-1.5 truncate">
                      {photo.component}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Caption Dialog */}
      <Dialog open={captionDialogOpen} onOpenChange={(open) => {
        if (!open && !uploading) {
          setCaptionDialogOpen(false);
          setPendingFile(null);
          setCaption("");
          setComponent("");
          if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
          }
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Photo Details</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {previewUrl && (
              <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div>
              <Label>Component</Label>
              <Select value={component} onValueChange={setComponent}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select component" />
                </SelectTrigger>
                <SelectContent>
                  {componentOptions.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Caption (optional)</Label>
              <Input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Describe what's shown..."
                className="mt-1"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCaptionDialogOpen(false);
                setPendingFile(null);
                setCaption("");
                setComponent("");
                if (previewUrl) {
                  URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                }
              }}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button onClick={uploadPhoto} disabled={uploading}>
              {uploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Upload Photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Photo Viewer Dialog */}
      <Dialog open={!!viewingPhoto} onOpenChange={() => setViewingPhoto(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{viewingPhoto?.component || "Photo"}</span>
            </DialogTitle>
          </DialogHeader>

          {viewingPhoto && (
            <div className="space-y-3">
              <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={viewingPhoto.photo_url}
                  alt={viewingPhoto.caption || "Survey photo"}
                  className="w-full h-full object-contain"
                />
              </div>
              {viewingPhoto.caption && (
                <p className="text-sm text-muted-foreground">
                  {viewingPhoto.caption}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
