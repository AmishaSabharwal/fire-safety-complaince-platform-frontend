import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { listDefectLibrary, DefectLibraryItem } from "@/services/settings";
import { addSurveyDefects, removeSurveyDefect } from "@/services/surveys";
import { Plus, Trash2, Search, AlertTriangle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type SurveyDefect = {
  id: string;
  defect_id?: string;
  defect_library_id?: string;
  notes: string | null;
  defect_library: DefectLibraryItem;
};

interface DefectSelectorProps {
  surveyId: string;
  existingDefects: SurveyDefect[];
  disabled?: boolean;
}

const severityColors: Record<string, string> = {
  critical: "bg-red-100 text-red-800 border-red-200",
  major: "bg-orange-100 text-orange-800 border-orange-200",
  minor: "bg-yellow-100 text-yellow-800 border-yellow-200",
};

export const DefectSelector = ({
  surveyId,
  existingDefects,
  disabled,
}: DefectSelectorProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [componentFilter, setComponentFilter] = useState<string>("all");
  const [selectedDefect, setSelectedDefect] =
    useState<DefectLibraryItem | null>(null);
  const [notes, setNotes] = useState("");

  const { data: defectLibrary } = useQuery({
    queryKey: ["defect-library"],
    queryFn: () => listDefectLibrary(),
  });

  const addDefectMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDefect) throw new Error("No defect selected");
      await addSurveyDefects(surveyId, [selectedDefect.id], notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey-defects", surveyId] });
      setDialogOpen(false);
      setSelectedDefect(null);
      setNotes("");
      toast({ title: "Defect added" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to add defect",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const removeDefectMutation = useMutation({
    mutationFn: async (defectId: string) => {
      await removeSurveyDefect(surveyId, defectId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey-defects", surveyId] });
      toast({ title: "Defect removed" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to remove defect",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const components = [
    ...new Set(
      defectLibrary?.map((d) => d.component || d.asset_type || "General") || [],
    ),
  ];
  const existingDefectIds = existingDefects.map(
    (d: any) => d.defect_id || d.defect_library_id || d.defect,
  );

  const filteredDefects = defectLibrary?.filter((d) => {
    const matchesSearch =
      (d.defect_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.description || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesComponent =
      componentFilter === "all" ||
      (d.component || d.asset_type || "General") === componentFilter;
    const notAlreadyAdded = !existingDefectIds.includes(d.id);
    return matchesSearch && matchesComponent && notAlreadyAdded;
  });

  return (
    <>
      <div className="space-y-4">
        {/* Existing Defects */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Recorded Defects
              </CardTitle>
              {!disabled && (
                <Button size="sm" onClick={() => setDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {existingDefects.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No defects recorded</p>
                {!disabled && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setDialogOpen(true)}
                  >
                    Add a defect
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {existingDefects.map((sd) => {
                  const defLib = sd.defect_library || ({} as any);
                  const defectName =
                    defLib.name ||
                    defLib.defect_name ||
                    (sd as any).defect_name ||
                    "Unknown";
                  const defectSeverity =
                    defLib.severity || (sd as any).severity || "minor";
                  const defectCategory =
                    defLib.category ||
                    defLib.component ||
                    (sd as any).component ||
                    "";
                  const remediationNotes =
                    defLib.remediation_notes || defLib.remediation_action || "";
                  return (
                    <div
                      key={sd.id}
                      className="p-3 border rounded-lg space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">
                              {defectName}
                            </span>
                            <Badge
                              variant="outline"
                              className={severityColors[defectSeverity]}
                            >
                              {defectSeverity}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {defectCategory}
                          </p>
                        </div>
                        {!disabled && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8"
                            onClick={() => removeDefectMutation.mutate(sd.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                      {sd.notes && (
                        <p className="text-sm bg-muted p-2 rounded">
                          {sd.notes}
                        </p>
                      )}
                      {remediationNotes && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium">Remediation:</span>{" "}
                          {remediationNotes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Defect Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Add Defect</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
            {/* Filters */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search defects..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select
                value={componentFilter}
                onValueChange={setComponentFilter}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Component" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Components</SelectItem>
                  {components.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Defect List */}
            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {filteredDefects?.map((defect) => (
                <div
                  key={defect.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedDefect?.id === defect.id
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50"
                  }`}
                  onClick={() => setSelectedDefect(defect)}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">
                      {defect.defect_name}
                    </span>
                    <Badge
                      variant="outline"
                      className={severityColors[defect.severity]}
                    >
                      {defect.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {defect.component || defect.asset_type || ""}
                  </p>
                  {defect.description && (
                    <p className="text-xs mt-1 line-clamp-2">
                      {defect.description}
                    </p>
                  )}
                </div>
              ))}
              {filteredDefects?.length === 0 && (
                <p className="text-center text-muted-foreground py-4">
                  No matching defects found
                </p>
              )}
            </div>

            {/* Notes for selected defect */}
            {selectedDefect && (
              <div>
                <label className="text-sm font-medium">Notes (optional)</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add specific notes about this defect..."
                  rows={2}
                  className="mt-1"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => addDefectMutation.mutate()}
              disabled={!selectedDefect || addDefectMutation.isPending}
            >
              {addDefectMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Add Defect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
