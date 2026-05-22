import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateWorkOrderDefect } from "@/services/workOrders";
import { uploadAndGetUrl } from "@/services/files";
import { api } from "@/lib/api";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Camera, Upload, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { getAssetTypeIcon } from "@/lib/assetTypes";
import { OperativeDeclarationDialog } from "./OperativeDeclarationDialog";

const SEV_STYLES: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  major:
    "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  minor:
    "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
};

type Props = {
  defect: any;
  onClose: () => void;
  workOrderId: string;
  workOrderStatus: string;
  canEdit: boolean;
  floorPlanUrl: string | null;
  floorAssets: any[];
  floorId: string | null;
  floorName: string | null;
};

export function DefectDetailDialog({
  defect,
  onClose,
  workOrderId,
  workOrderStatus,
  canEdit,
  floorPlanUrl,
  floorAssets,
  floorId,
  floorName,
}: Props) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(defect?.notes || "");
  const [saving, setSaving] = useState(false);
  const [showDeclaration, setShowDeclaration] = useState(false);

  const { data: declarations = [] } = useQuery({
    queryKey: ["operative-declarations", defect?.id],
    queryFn: async () => {
      const res = await api.get<{ data: any[] }>(
        `/api/work-orders/${workOrderId}/defects/${defect.id}/declarations/`,
      );
      return res.data || [];
    },
    enabled: !!defect?.id,
  });

  if (!defect) return null;

  const uploadPhoto = async (type: "before" | "after", file: File) => {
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

  const saveNotes = async () => {
    setSaving(true);
    await updateWorkOrderDefect(workOrderId, defect.id, { notes } as any);
    setSaving(false);
    queryClient.invalidateQueries({
      queryKey: ["work-order-defects", workOrderId],
    });
    toast.success("Notes saved");
  };

  const toggleStatus = async () => {
    if (defect.status === "pending" && declarations.length === 0) {
      setShowDeclaration(true);
      return;
    }
    const newStatus = defect.status === "pending" ? "completed" : "pending";
    await updateWorkOrderDefect(workOrderId, defect.id, {
      status: newStatus,
    } as any);
    queryClient.invalidateQueries({
      queryKey: ["work-order-defects", workOrderId],
    });
    toast.success(`Defect ${newStatus}`);
    onClose();
  };

  const handleDeclarationComplete = async () => {
    setShowDeclaration(false);
    await updateWorkOrderDefect(workOrderId, defect.id, {
      status: "completed",
    } as any);
    queryClient.invalidateQueries({
      queryKey: ["work-order-defects", workOrderId],
    });
    queryClient.invalidateQueries({
      queryKey: ["operative-declarations", defect.id],
    });
    toast.success("Defect completed with declaration");
    onClose();
  };

  return (
    <Dialog
      open={!!defect}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {defect.component}
            <Badge
              variant="outline"
              className={`text-xs border ${SEV_STYLES[defect.severity] || ""}`}
            >
              {defect.severity}
            </Badge>
            <Badge
              variant={defect.status === "completed" ? "default" : "secondary"}
              className="text-xs"
            >
              {defect.status === "completed" ? "Completed" : "Pending"}
            </Badge>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">{defect.description}</p>

          {defect.compliance && (
            <div className="rounded-lg bg-muted/40 border p-3 space-y-2">
              {defect.compliance.regulatory_reference && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                    Regulatory Reference
                  </span>
                  <p className="text-sm font-medium mt-0.5">
                    {defect.compliance.regulatory_reference}
                  </p>
                </div>
              )}
              {defect.compliance.remediation_action && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                    Remediation
                  </span>
                  <p className="text-sm mt-0.5">
                    {defect.compliance.remediation_action}
                  </p>
                </div>
              )}
            </div>
          )}

          {floorPlanUrl && (
            <div>
              <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                Asset Location
              </span>
              <div className="relative w-full aspect-video bg-muted rounded-lg overflow-hidden mt-1.5 border">
                <img
                  src={floorPlanUrl}
                  alt="Floor plan"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
                {(floorAssets || []).map((a: any) => {
                  const ax = Number(a.floor_plan_x) || 50;
                  const ay = Number(a.floor_plan_y) || 50;
                  const isTarget = a.id === defect.asset_id;
                  const Icon = getAssetTypeIcon(a.asset_type);
                  const statusBg: Record<string, string> = {
                    compliant: "bg-status-compliant",
                    non_compliant: "bg-status-non-compliant",
                    requires_inspection: "bg-status-attention",
                    work_in_progress: "bg-status-in-progress",
                    not_inspected: "bg-status-not-inspected",
                  };
                  const bg =
                    statusBg[a.compliance_status] || statusBg.not_inspected;
                  return (
                    <div
                      key={a.id}
                      className={`absolute flex items-center justify-center rounded-full border-2 shadow ${bg} ${
                        isTarget
                          ? "w-9 h-9 -ml-[18px] -mt-[18px] z-20 border-primary ring-2 ring-primary/40 animate-pulse"
                          : "w-5 h-5 -ml-2.5 -mt-2.5 z-10 border-background/50 opacity-40"
                      }`}
                      style={{ left: `${ax}%`, top: `${ay}%` }}
                    >
                      <Icon
                        className={`text-white drop-shadow ${isTarget ? "h-4 w-4" : "h-2.5 w-2.5"}`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between mt-1.5 text-xs text-muted-foreground">
                <span>
                  {floorName} — {defect.asset?.asset_reference}
                </span>
                {floorId && (
                  <Link
                    to={`/floors/${floorId}`}
                    className="text-primary hover:underline"
                  >
                    View Floor →
                  </Link>
                )}
              </div>
            </div>
          )}

          <Separator />

          {/* Photos */}
          <div className="grid gap-4 grid-cols-2">
            {(["before", "after"] as const).map((type) => {
              const url = defect[`${type}_photo_url`];
              return (
                <div key={type}>
                  <Label className="text-xs capitalize mb-1.5 block">
                    {type}
                  </Label>
                  {url ? (
                    <img
                      src={url}
                      alt={type}
                      className="w-full h-36 object-cover rounded-lg border"
                    />
                  ) : (
                    <div className="w-full h-36 border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-muted-foreground gap-1">
                      <Camera className="h-5 w-5" />
                      <span className="text-[10px]">No photo</span>
                    </div>
                  )}
                  {canEdit && workOrderStatus !== "verified" && (
                    <label className="mt-1.5 inline-flex items-center gap-1 text-xs text-primary cursor-pointer hover:underline">
                      <Upload className="h-3 w-3" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadPhoto(type, file);
                        }}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          {/* Declarations */}
          {declarations.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                Operative Declarations
              </span>
              {declarations.map((d: any) => (
                <div
                  key={d.id}
                  className="flex items-center gap-2 text-xs bg-primary/5 rounded-md px-3 py-2"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="font-medium">{d.signed_name}</span>
                  <span className="text-muted-foreground ml-auto">
                    {new Date(d.signed_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Notes & Actions */}
          {canEdit && workOrderStatus !== "verified" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Site Notes</Label>
                <Textarea
                  placeholder="Add notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[60px] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  onClick={saveNotes}
                >
                  Save Notes
                </Button>
                <Button
                  size="sm"
                  variant={defect.status === "pending" ? "default" : "outline"}
                  onClick={toggleStatus}
                >
                  {defect.status === "pending" ? (
                    <>
                      <ShieldCheck className="h-3 w-3 mr-1" />
                      Complete & Declare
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
              <p className="text-sm text-muted-foreground mt-1">
                {defect.notes}
              </p>
            </div>
          ) : null}
        </div>
      </DialogContent>

      {showDeclaration && (
        <OperativeDeclarationDialog
          open={showDeclaration}
          onClose={() => setShowDeclaration(false)}
          defectId={defect.id}
          workOrderId={workOrderId}
          defectComponent={defect.component}
          onDeclared={handleDeclarationComplete}
        />
      )}
    </Dialog>
  );
}
