import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { declareDefect } from "@/services/workOrders";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ShieldCheck, Clock } from "lucide-react";
import { format } from "date-fns";

type Props = {
  open: boolean;
  onClose: () => void;
  defectId: string;
  workOrderId: string;
  defectComponent: string;
  onDeclared: () => void;
};

export function OperativeDeclarationDialog({
  open,
  onClose,
  defectId,
  workOrderId,
  defectComponent,
  onDeclared,
}: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [signedName, setSignedName] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: existingDeclarations = [] } = useQuery({
    queryKey: ["operative-declarations", defectId],
    queryFn: async () => {
      const res = await api.get<{ data: any[] }>(
        `/api/work-orders/${workOrderId}/defects/${defectId}/declarations/`,
      );
      return res.data || [];
    },
    enabled: open,
  });

  const alreadySigned = existingDeclarations.some(
    (d: any) => d.user_id === user?.id,
  );

  const handleSign = async () => {
    if (!signedName.trim()) {
      toast.error("Please type your full name");
      return;
    }
    if (!confirmed) {
      toast.error("Please confirm the declaration");
      return;
    }
    setSaving(true);
    try {
      await declareDefect(workOrderId, defectId, {
        signed_name: signedName,
        declaration_text:
          "I confirm this work has been completed to the required standard and all remediation actions have been carried out.",
      });
      toast.success("Declaration signed");
      queryClient.invalidateQueries({
        queryKey: ["operative-declarations", defectId],
      });
      onDeclared();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Operative Declaration
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg bg-muted/50 border p-3">
            <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Defect
            </span>
            <p className="text-sm font-medium mt-0.5">{defectComponent}</p>
          </div>

          {existingDeclarations.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                Previous Sign-offs
              </span>
              {existingDeclarations.map((d: any) => (
                <div
                  key={d.id}
                  className="flex items-center gap-2 text-xs bg-primary/5 rounded-md px-3 py-2"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="font-medium">{d.signed_name}</span>
                  <span className="text-muted-foreground ml-auto flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {format(new Date(d.signed_at), "dd MMM yyyy HH:mm")}
                  </span>
                </div>
              ))}
            </div>
          )}

          {alreadySigned ? (
            <div className="text-sm text-primary font-medium text-center py-4">
              ✓ You have already signed this declaration
            </div>
          ) : (
            <>
              <div className="rounded-lg border p-3 text-sm">
                <p className="italic text-muted-foreground">
                  "I confirm this work has been completed to the required
                  standard and all remediation actions have been carried out."
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Type your full name to sign *</Label>
                <Input
                  value={signedName}
                  onChange={(e) => setSignedName(e.target.value)}
                  placeholder="Full name"
                  className="h-9 text-sm font-medium"
                />
              </div>

              <div className="flex items-start gap-2">
                <Checkbox
                  id="confirm-declaration"
                  checked={confirmed}
                  onCheckedChange={(v) => setConfirmed(v === true)}
                  className="mt-0.5"
                />
                <label
                  htmlFor="confirm-declaration"
                  className="text-xs text-muted-foreground cursor-pointer"
                >
                  I understand this is a legal declaration and the information
                  provided is accurate to the best of my knowledge
                </label>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {!alreadySigned && (
            <Button
              size="sm"
              onClick={handleSign}
              disabled={saving || !signedName.trim() || !confirmed}
            >
              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
              Sign Declaration
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
