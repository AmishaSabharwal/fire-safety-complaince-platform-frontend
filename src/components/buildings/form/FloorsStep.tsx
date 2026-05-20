import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Upload, Loader2 } from "lucide-react";
import { deleteFile, uploadAndGetUrl } from "@/services/files";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

export interface FloorEntry {
  id?: string;
  floor_name: string;
  floor_number: number;
  floor_block: string;
  notes: string;
  floor_plan_url?: string;
}

interface FloorsStepProps {
  floors: FloorEntry[];
  onFloorsChange: (floors: FloorEntry[]) => void;
  form: UseFormReturn<any>
}

export const FloorsStep = ({ floors, onFloorsChange, form }: FloorsStepProps) => {
  const { toast } = useToast();
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

const addFloor = () => {
  const nextNumber = floors.length > 0
    ? Math.max(...floors.map(f => f.floor_number)) + 1
    : 0;
  const newFloor = { 
    floor_name: `Floor ${nextNumber}`, 
    floor_number: nextNumber, 
    floor_block: "", 
    notes: "" 
  };
  const updated = [...floors, newFloor];
  onFloorsChange(updated);
  form.setValue("floors", updated); // sync form array too
};

const removeFloor = (index: number) => {
  const updated = floors.filter((_, i) => i !== index);
  onFloorsChange(updated);
  form.setValue("floors", updated); // sync form array too
};

  const updateFloor = (index: number, field: keyof FloorEntry, value: string | number) => {
  const updated = [...floors];
  updated[index] = { ...updated[index], [field]: value };
  onFloorsChange(updated);
  form.setValue("floors", updated); // sync form array too
};

  const handleUploadBlueprint = async (index: number, file: File) => {
    setUploadingIndex(index);
    try {
      const res = await uploadAndGetUrl(file, "floor_plan");
      updateFloor(index, "floor_plan_url", res.file_url);
      toast({ title: "Blueprint uploaded" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleDeleteBlueprint = async (index: number) => {
    try {
      const floor = floors[index];
      const floorId = floor?.id;

      // Call API only if exists in DB
      if (floorId) {
        await deleteFile(floorId); // or your removeFloorBlueprint
      }

      // Update UI
      updateFloor(index, "floor_plan_url", "");

      toast({ title: "Blueprint removed" });

    } catch (err: any) {
      console.error(err);
      toast({
        title: "Delete failed",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Add the floors for this building. You can upload blueprints per floor.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={addFloor}>
          <Plus className="mr-2 h-4 w-4" />
          Add Floor
        </Button>
      </div>

      {floors?.length === 0 ? (
        <div className="text-center py-8 border border-dashed rounded-lg">
          <p className="text-muted-foreground text-sm mb-2">No floors added yet</p>
          <Button type="button" variant="link" size="sm" onClick={addFloor}>
            Add your first floor
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-[60px_1fr_1fr_auto_auto] gap-2 text-xs font-medium text-muted-foreground px-1">
            <span>Number *</span>
            <span>Name *</span>
            <span>Block</span>
            <span>Blueprint *</span>
            <span className="w-9" />
          </div>
          {floors?.map((floor, index) => (
            <div key={index} className="grid grid-cols-[60px_1fr_1fr_auto_auto] gap-2 items-center">
              <FormField
                control={form?.control}
                name={`floors.${index}.floor_number`}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        type="number"
                        value={floor?.floor_number}
                        onChange={(e) =>
                          updateFloor(
                            index,
                            "floor_number",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="text-center"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form?.control}
                name={`floors.${index}.floor_name`} 
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        value={floor?.floor_name}
                        onChange={(e) =>
                          updateFloor(index, "floor_name", e.target.value)
                        }
                        placeholder="Floor name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form?.control}
                name={`floors.${index}.floor_block`}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        value={floor?.floor_block}
                        onChange={(e) => updateFloor(index, "floor_block", e.target.value)}
                        placeholder="e.g. Block A"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}                              
              />
              <div className="flex items-center gap-2">
                {floor?.floor_plan_url ? (
                  <>
                    <img
                      src={floor?.floor_plan_url}
                      alt="Blueprint"
                      className="h-10 w-10 object-cover rounded border cursor-pointer"
                      onClick={() => window.open(floor.floor_plan_url, "_blank")}
                    />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          ✕
                        </Button>
                      </AlertDialogTrigger>

                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove Blueprint?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove the uploaded blueprint for this floor. You can upload it again later.
                          </AlertDialogDescription>
                        </AlertDialogHeader>

                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>

                          <AlertDialogAction
                            onClick={() => handleDeleteBlueprint(index)}
                            className="bg-black text-white hover:bg-black/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    disabled={uploadingIndex === index}
                    onClick={() => {
                      const input = document.createElement("input");
                      input.type = "file";
                      input.accept = "image/*,.pdf";
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0];
                        if (file) handleUploadBlueprint(index, file);
                      };
                      input.click();
                    }}
                  >
                    {uploadingIndex === index ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>
              <AlertDialog>
  <AlertDialogTrigger asChild>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="text-destructive hover:text-destructive"
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  </AlertDialogTrigger>

  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
      <AlertDialogDescription>
        This will remove <strong>{floor.floor_name || `Floor ${floor.floor_number}`}</strong> from the building. This action cannot be undone.
      </AlertDialogDescription>
    </AlertDialogHeader>

    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction
        onClick={() => removeFloor(index)}
        className="bg-destructive text-white hover:bg-destructive/90"
      >
        Delete
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
