import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { updateWorkOrderDefect } from "@/services/workOrders";
import { uploadAndGetUrl } from "@/services/files";
import { toast } from "sonner";
import { Upload, CheckCircle2, Clock, Camera } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const severityColors: Record<string, string> = {
  critical: "bg-destructive/20 text-destructive",
  major:
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  minor:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

interface DefectData {
  id: string;
  work_order_id: string;
  asset_id: string;
  description: string;
  component: string;
  severity: string;
  before_photo_url: string | null;
  after_photo_url: string | null;
  notes: string | null;
  status: string;
  asset?: {
    asset_reference: string;
    floor?: {
      name: string;
    } | null;
  } | null;
}

interface WorkOrderDefectCardProps {
  defect: DefectData;
  canEdit: boolean;
  workOrderId: string;
}

export function WorkOrderDefectCard({
  defect,
  canEdit,
  workOrderId,
}: WorkOrderDefectCardProps) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(defect.notes || "");
  const [saving, setSaving] = useState(false);

  const handlePhotoUpload = async (type: "before" | "after", file: File) => {
    try {
      const url = await uploadAndGetUrl(file, "survey-photos");
      const updateKey =
        type === "before" ? "before_photo_url" : "after_photo_url";
      await updateWorkOrderDefect(workOrderId, defect.id, {
        [updateKey]: url,
      } as any);
      queryClient.invalidateQueries({
        queryKey: ["work-order-defects", workOrderId],
      });
      toast.success(`${type === "before" ? "Before" : "After"} photo uploaded`);
    } catch {
      toast.error("Upload failed");
    }
  };

  const handleSaveNotes = async () => {
    setSaving(true);
    try {
      await updateWorkOrderDefect(workOrderId, defect.id, { notes } as any);
      queryClient.invalidateQueries({
        queryKey: ["work-order-defects", workOrderId],
      });
      toast.success("Notes saved");
    } catch {
      toast.error("Failed to save notes");
    }
    setSaving(false);
  };

  const handleToggleStatus = async () => {
    const newStatus = defect.status === "pending" ? "completed" : "pending";
    try {
      await updateWorkOrderDefect(workOrderId, defect.id, {
        status: newStatus,
      } as any);
      queryClient.invalidateQueries({
        queryKey: ["work-order-defects", workOrderId],
      });
      toast.success(`Defect marked as ${newStatus}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  return (
    <Card
      className={
        defect.status === "completed" ? "border-accent/50 bg-accent/5" : ""
      }
    >
      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-sm">
                {defect.asset?.asset_reference || "—"}
              </span>
              {defect.asset?.floor && (
                <span className="text-xs text-muted-foreground">
                  • {(defect.asset.floor as any).name}
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                • {defect.component}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {defect.description}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge className={severityColors[defect.severity]}>
              {defect.severity.charAt(0).toUpperCase() +
                defect.severity.slice(1)}
            </Badge>
            {defect.status === "completed" ? (
              <CheckCircle2 className="h-5 w-5 text-accent" />
            ) : (
              <Clock className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
        </div>

        {/* Photos */}
        <div className="grid gap-4 sm:grid-cols-2">
          <PhotoSlot
            label="Before"
            url={defect.before_photo_url}
            canUpload={canEdit}
            onUpload={(f) => handlePhotoUpload("before", f)}
          />
          <PhotoSlot
            label="After"
            url={defect.after_photo_url}
            canUpload={canEdit}
            onUpload={(f) => handlePhotoUpload("after", f)}
          />
        </div>

        {/* Notes & Actions */}
        {canEdit ? (
          <div className="space-y-2">
            <Label className="text-xs">Site Notes</Label>
            <Textarea
              placeholder="Add notes about this defect..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[60px] text-sm"
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleSaveNotes}
                disabled={saving}
              >
                Save Notes
              </Button>
              <Button
                size="sm"
                variant={defect.status === "pending" ? "default" : "outline"}
                onClick={handleToggleStatus}
              >
                {defect.status === "pending" ? (
                  <>
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Mark Complete
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3 mr-1" />
                    Reopen
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : defect.notes ? (
          <div>
            <Label className="text-xs">Site Notes</Label>
            <p className="text-sm text-muted-foreground mt-1">{defect.notes}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function PhotoSlot({
  label,
  url,
  canUpload,
  onUpload,
}: {
  label: string;
  url: string | null;
  canUpload: boolean;
  onUpload: (file: File) => void;
}) {
  return (
    <div>
      <Label className="mb-1 block text-xs">{label}</Label>
      {url ? (
        <img
          src={url}
          alt={label}
          className="w-full h-32 object-cover rounded-md border"
        />
      ) : (
        <div className="w-full h-32 border-2 border-dashed rounded-md flex items-center justify-center text-muted-foreground text-xs">
          <Camera className="h-4 w-4 mr-1" /> No photo
        </div>
      )}
      {canUpload && (
        <label className="mt-1 inline-flex items-center gap-1 text-xs text-primary cursor-pointer hover:underline">
          <Upload className="h-3 w-3" />
          Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
            }}
          />
        </label>
      )}
    </div>
  );
}
