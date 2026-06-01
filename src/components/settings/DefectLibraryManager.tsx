import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listDefectLibrary,
  createDefectLibraryItem,
  updateDefectLibraryItem,
  deleteDefectLibraryItem,
  type DefectLibraryItem,
} from "@/services/settings";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  AlertTriangle,
  AlertCircle,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { DefectDialog } from "./DefectDialog";

type Defect = DefectLibraryItem & {
  defect_name: string;
  component: string;
  remediation_action?: string | null;
  regulatory_reference?: string | null;
  estimated_cost_min?: string | number | null;
  estimated_cost_max?: string | number | null;
};

const COMPONENTS = [
  "All Components",
  "Door Closer",
  "Door Leaf",
  "Frame Assembly",
  "Gaps",
  "Glass Panel",
  "Hinges",
  "Ironmongery",
  "Locks & Handles",
  "Smoke Seals",
];

const SEVERITIES = ["all", "critical", "major", "minor"] as const;

export function DefectLibraryManager() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [componentFilter, setComponentFilter] = useState("All Components");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDefect, setEditingDefect] = useState<Defect | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [defectToDelete, setDefectToDelete] = useState<Defect | null>(null);
  const [usageCount, setUsageCount] = useState<number>(0);

  const { data: defects, isLoading } = useQuery({
    queryKey: ["defect-library"],
    queryFn: async () => {
      const data = await listDefectLibrary();
      return data as unknown as Defect[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: Partial<Defect>) => {
      await createDefectLibraryItem(values as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["defect-library"] });
      toast.success("Defect added successfully");
      setDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error("Failed to add defect: " + error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id: string;
      values: Partial<Defect>;
    }) => {
      await updateDefectLibraryItem(id, values as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["defect-library"] });
      toast.success("Defect updated successfully");
      setDialogOpen(false);
      setEditingDefect(null);
    },
    onError: (error: any) => {
      toast.error("Failed to update defect: " + error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteDefectLibraryItem(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["defect-library"] });
      toast.success("Defect deleted successfully");
      setDeleteDialogOpen(false);
      setDefectToDelete(null);
    },
    onError: (error: any) => {
      toast.error("Failed to delete defect: " + error.message);
    },
  });

  const handleEdit = (defect: Defect) => {
    setEditingDefect(defect);
    setDialogOpen(true);
  };

  const handleDelete = async (defect: Defect) => {
    // Usage count check is now handled server-side; default to 0
    setUsageCount(0);
    setDefectToDelete(defect);
    setDeleteDialogOpen(true);
  };

  const handleSubmit = (values: Partial<Defect>) => {
    if (editingDefect) {
      updateMutation.mutate({ id: editingDefect.id, values });
    } else {
      createMutation.mutate(values);
    }
  };

  const filteredDefects = defects?.filter((defect) => {
    const matchesSearch =
      defect.defect_name.toLowerCase().includes(search.toLowerCase()) ||
      defect.description?.toLowerCase().includes(search.toLowerCase());
    const matchesComponent =
      componentFilter === "All Components" ||
      defect.component === componentFilter;
    const matchesSeverity =
      severityFilter === "all" || defect.severity === severityFilter;
    return matchesSearch && matchesComponent && matchesSeverity;
  });

  const stats = {
    total: defects?.length || 0,
    critical: defects?.filter((d) => d.severity === "critical").length || 0,
    major: defects?.filter((d) => d.severity === "major").length || 0,
    minor: defects?.filter((d) => d.severity === "minor").length || 0,
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return (
          <Badge variant="destructive" className="gap-1">
            <AlertTriangle className="h-3 w-3" />
            Critical
          </Badge>
        );
      case "major":
        return (
          <Badge className="gap-1 bg-amber-500 hover:bg-amber-600 text-white">
            <AlertCircle className="h-3 w-3" />
            Major
          </Badge>
        );
      case "minor":
        return (
          <Badge variant="secondary" className="gap-1">
            <Info className="h-3 w-3" />
            Minor
          </Badge>
        );
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const formatCost = (min?: number | null, max?: number | null) => {
    if (!min && !max) return "-";
    if (min && max) return `£${min} - £${max}`;
    if (min) return `From £${min}`;
    if (max) return `Up to £${max}`;
    return "-";
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Defects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-destructive">
              Critical
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {stats.critical}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-amber-600">
              Major
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {stats.major}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Minor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.minor}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search defects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={componentFilter} onValueChange={setComponentFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Component" />
            </SelectTrigger>
            <SelectContent>
              {COMPONENTS.map((comp) => (
                <SelectItem key={comp} value={comp}>
                  {comp}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              {SEVERITIES.map((sev) => (
                <SelectItem key={sev} value={sev}>
                  {sev === "all"
                    ? "All Severities"
                    : sev.charAt(0).toUpperCase() + sev.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          onClick={() => {
            setEditingDefect(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Defect
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Defect Name</TableHead>
                <TableHead>Component</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Cost Range</TableHead>
                <TableHead>Regulatory Ref</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredDefects?.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No defects found
                  </TableCell>
                </TableRow>
              ) : (
                filteredDefects?.map((defect) => (
                  <TableRow key={defect.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{defect.defect_name}</div>
                        {defect.description && (
                          <div className="text-sm text-muted-foreground line-clamp-1">
                            {defect.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{defect.component}</TableCell>
                    <TableCell>{getSeverityBadge(defect.severity)}</TableCell>
                    <TableCell>
                      {formatCost(
                        defect.estimated_cost_min
                          ? Number(defect.estimated_cost_min)
                          : null,
                        defect.estimated_cost_max
                          ? Number(defect.estimated_cost_max)
                          : null,
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {defect.regulatory_reference || "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(defect)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(defect)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <DefectDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingDefect(null);
        }}
        defect={editingDefect}
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Defect</AlertDialogTitle>
            <AlertDialogDescription>
              {usageCount > 0 ? (
                <>
                  <span className="text-destructive font-medium">
                    Warning: This defect is used in {usageCount} survey(s).
                  </span>
                  <br />
                  Deleting it may affect historical survey data. Are you sure
                  you want to proceed?
                </>
              ) : (
                <>
                  Are you sure you want to delete "{defectToDelete?.defect_name}
                  "? This action cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                defectToDelete && deleteMutation.mutate(defectToDelete.id)
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
