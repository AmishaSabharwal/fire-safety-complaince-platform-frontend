import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listCustomStatuses,
  createCustomStatus,
  deleteCustomStatus,
} from "@/services/settings";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

const ENTITY_TYPES = [
  { value: "survey", label: "Survey" },
  { value: "work_order", label: "Work Order" },
];

const DEFAULT_SURVEY_STATUSES = [
  "draft",
  "in_progress",
  "submitted",
  "under_review",
  "approved",
  "rejected",
];
const DEFAULT_WO_STATUSES = [
  "created",
  "assigned",
  "in_progress",
  "completed",
  "verified",
  "cancelled",
];

export function CustomStatusManager() {
  const queryClient = useQueryClient();
  const [entityType, setEntityType] = useState("survey");
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState("#6b7280");

  const { data: statuses, isLoading } = useQuery({
    queryKey: ["custom-statuses"],
    queryFn: async () => {
      const data = await listCustomStatuses();
      return data as any[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      await createCustomStatus({
        entity_type: entityType,
        status_key: newKey,
        label: newLabel,
        color: newColor,
        sort_order:
          statuses?.filter((s: any) => s.entity_type === entityType).length ||
          0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-statuses"] });
      setNewKey("");
      setNewLabel("");
      setNewColor("#6b7280");
      toast.success("Status added");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteCustomStatus(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-statuses"] });
      toast.success("Status removed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const defaultStatuses =
    entityType === "survey" ? DEFAULT_SURVEY_STATUSES : DEFAULT_WO_STATUSES;
  const filtered = statuses?.filter((s) => s.entity_type === entityType) || [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Custom Status Labels</CardTitle>
          <CardDescription>
            Customise how statuses are displayed throughout the app. Map
            internal status keys to friendly labels and colors.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-4 items-end">
            <div className="space-y-2">
              <Label>Entity Type</Label>
              <Select value={entityType} onValueChange={setEntityType}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Default statuses:{" "}
            {defaultStatuses.map((s) => (
              <Badge key={s} variant="outline" className="mr-1 text-xs">
                {s.replace("_", " ")}
              </Badge>
            ))}
          </div>

          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status Key</TableHead>
                  <TableHead>Display Label</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                        {s.status_key}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge
                        style={{ backgroundColor: s.color, color: "#fff" }}
                      >
                        {s.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-5 h-5 rounded border"
                          style={{ backgroundColor: s.color }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {s.color}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(s.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center text-muted-foreground py-4"
                    >
                      No custom statuses. Default labels will be used.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          <div className="border-t pt-4">
            <h4 className="text-sm font-medium mb-3">Add Custom Status</h4>
            <div className="grid grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <Label className="text-xs">Status Key</Label>
                <Select value={newKey} onValueChange={setNewKey}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    {defaultStatuses.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Display Label</Label>
                <Input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="e.g. In Review"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="h-10 w-10 rounded cursor-pointer border"
                  />
                  <Input
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="flex-1"
                  />
                </div>
              </div>
              <Button
                onClick={() => addMutation.mutate()}
                disabled={!newKey || !newLabel || addMutation.isPending}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
