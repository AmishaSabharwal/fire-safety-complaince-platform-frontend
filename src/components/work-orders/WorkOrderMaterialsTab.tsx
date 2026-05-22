import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listWorkOrderMaterials,
  addWorkOrderMaterial,
  deleteWorkOrderMaterial,
} from "@/services/workOrders";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Package, Trash2 } from "lucide-react";

type Props = { workOrderId: string; defects?: any[] };

const UNITS = ["units", "m", "m²", "kg", "litres", "sheets", "rolls", "sets"];

export function WorkOrderMaterialsTab({ workOrderId, defects = [] }: Props) {
  const { user, isAdmin, isManagement } = useAuth();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    material_name: "",
    quantity: "1",
    unit: "units",
    unit_cost: "0",
    defect_id: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ["work-order-materials", workOrderId],
    queryFn: async () => {
      return await listWorkOrderMaterials(workOrderId);
    },
  });

  const totalCost = materials.reduce(
    (sum: number, m: any) => sum + (Number(m.total_cost) || 0),
    0,
  );
  const canManage = isAdmin || isManagement;

  const handleAdd = async () => {
    if (!form.material_name.trim()) {
      toast.error("Material name required");
      return;
    }
    setSaving(true);
    try {
      await addWorkOrderMaterial(workOrderId, {
        name: form.material_name,
        quantity: parseFloat(form.quantity) || 1,
        unit_cost: String(parseFloat(form.unit_cost) || 0),
        notes: form.notes || null,
      } as any);
      toast.success("Material added");
      setShowAdd(false);
      setForm({
        material_name: "",
        quantity: "1",
        unit: "units",
        unit_cost: "0",
        defect_id: "",
        notes: "",
      });
      queryClient.invalidateQueries({
        queryKey: ["work-order-materials", workOrderId],
      });
    } catch (err: any) {
      toast.error(err.message);
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    await deleteWorkOrderMaterial(workOrderId, id);
    queryClient.invalidateQueries({
      queryKey: ["work-order-materials", workOrderId],
    });
    toast.success("Material removed");
  };

  if (isLoading)
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        Loading...
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Materials Used</h3>
          <Badge variant="outline" className="text-xs">
            {materials.length}
          </Badge>
        </div>
        {canManage && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={() => setShowAdd(true)}
          >
            <Plus className="h-3 w-3 mr-1" /> Add Material
          </Button>
        )}
      </div>

      {materials.length > 0 ? (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Material</TableHead>
                  <TableHead className="text-xs text-right">Qty</TableHead>
                  <TableHead className="text-xs text-right">
                    Unit Cost
                  </TableHead>
                  <TableHead className="text-xs text-right">Total</TableHead>
                  {canManage && <TableHead className="w-10" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {materials.map((m: any) => {
                  const defect = defects.find((d: any) => d.id === m.defect_id);
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="text-sm font-medium">
                          {m.name || m.material_name}
                        </div>
                        {defect && (
                          <span className="text-[10px] text-muted-foreground">
                            {defect.component}
                          </span>
                        )}
                        {m.notes && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {m.notes}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {m.quantity} {m.unit}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        £{Number(m.unit_cost).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-sm font-medium">
                        £{Number(m.total_cost).toFixed(2)}
                      </TableCell>
                      {canManage && (
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => handleDelete(m.id)}
                          >
                            <Trash2 className="h-3 w-3 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <div className="flex justify-end px-4">
            <div className="text-sm font-semibold">
              Total: £{totalCost.toFixed(2)}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No materials recorded yet.
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Add Material</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Material Name *</Label>
              <Input
                value={form.material_name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, material_name: e.target.value }))
                }
                placeholder="e.g. Fire door closer"
                className="h-9 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Quantity</Label>
                <Input
                  type="number"
                  value={form.quantity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, quantity: e.target.value }))
                  }
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit</Label>
                <Select
                  value={form.unit}
                  onValueChange={(v) => setForm((f) => ({ ...f, unit: v }))}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit Cost (£)</Label>
                <Input
                  type="number"
                  value={form.unit_cost}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, unit_cost: e.target.value }))
                  }
                  className="h-9 text-sm"
                />
              </div>
            </div>
            {defects.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs">Link to Defect (optional)</Label>
                <Select
                  value={form.defect_id}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, defect_id: v }))
                  }
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {defects.map((d: any) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.component} — {d.description?.slice(0, 40)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notes: e.target.value }))
                }
                placeholder="Additional details..."
                className="min-h-[50px] text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={handleAdd} disabled={saving}>
              Add Material
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
