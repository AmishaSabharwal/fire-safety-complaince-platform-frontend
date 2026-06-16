import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Upload, Loader2 } from "lucide-react";
import { deleteFile, uploadAndGetUrl } from "@/services/files";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ConfirmActionModal } from "@/components/modals/ConfirmActionModal";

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
  form: UseFormReturn<any>;
}

export const FloorsStep = ({
  floors,
  onFloorsChange,
  form,
}: FloorsStepProps) => {
  const { toast } = useToast();
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [showWarning, setShowWarning] = useState(false);
  const totalFloors = form.watch("total_floors") || 0;

  const performAddFloor = () => {
    const nextNumber =
      floors.length > 0
        ? Math.max(...floors.map((f) => f.floor_number)) + 1
        : 0;
    const newFloor = {
      floor_name: `Floor ${nextNumber}`,
      floor_number: nextNumber,
      floor_block: "",
      notes: "",
    };
    const updated = [...floors, newFloor];
    onFloorsChange(updated);
    form.setValue("floors", updated); // sync form array too
  };

  const handleAddFloorClick = () => {
    if (totalFloors > 0 && floors.length >= totalFloors) {
      setShowWarning(true);
    } else {
      performAddFloor();
    }
  };

  const confirmAddFloor = () => {
    performAddFloor();
    form.setValue("total_floors", floors.length + 1);
    setShowWarning(false);
  };

  const removeFloor = (index: number) => {
    const updated = floors.filter((_, i) => i !== index);
    onFloorsChange(updated);
    form.setValue("floors", updated); // sync form array too
  };

  const updateFloor = (
    index: number,
    field: keyof FloorEntry,
    value: string | number,
  ) => {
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
      toast({
        title: "Upload failed",
        description: err.message,
        variant: "destructive",
      });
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddFloorClick}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Floor
        </Button>
        <ConfirmActionModal
          isOpen={showWarning}
          onClose={() => setShowWarning(false)}
          title="Add Extra Floor?"
          description={`You initially specified that this building has ${totalFloors} floors, but you are about to add more. If you continue, the total floors value for the building will be automatically updated.`}
          onConfirm={confirmAddFloor}
        />
      </div>

      {floors?.length === 0 ? (
        <div className="text-center py-8 border border-dashed rounded-lg">
          The building's total floor count is currently set to ${totalFloors}.
          Adding additional floors will automatically update this value to match
          the actual number of floors associated with the building.
          <p className="text-muted-foreground text-sm mb-2">
            No floors added yet
          </p>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={handleAddFloorClick}
          >
            Add your first floor
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {floors?.map((floor, index) => (
            <div
              key={index}
              className="border border-zinc-200 rounded-lg p-4 bg-zinc-50/40 space-y-3"
            >
              {/* Floor header */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                  Floor {index + 1}
                </span>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will remove{" "}
                        <strong>
                          {floor.floor_name || `Floor ${floor.floor_number}`}
                        </strong>{" "}
                        from the building. This action cannot be undone.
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

              {/* Fields row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Floor Number */}
                <FormField
                  control={form?.control}
                  name={`floors.${index}.floor_number`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-zinc-500">
                        Number *
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          value={floor?.floor_number}
                          className="text-center"
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            updateFloor(index, "floor_number", val);
                            field.onChange(val);
                            form.clearErrors(`floors.${index}.floor_number`);
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                {/* Floor Name */}
                <FormField
                  control={form?.control}
                  name={`floors.${index}.floor_name`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-zinc-500">
                        Name *
                      </FormLabel>
                      <FormControl>
                        <Input
                          value={floor?.floor_name}
                          placeholder="e.g. Ground Floor"
                          onChange={(e) => {
                            updateFloor(index, "floor_name", e.target.value);
                            field.onChange(e.target.value);
                            form.clearErrors(`floors.${index}.floor_name`);
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                {/* Block */}
                <FormField
                  control={form?.control}
                  name={`floors.${index}.floor_block`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-zinc-500">
                        Block
                      </FormLabel>
                      <FormControl>
                        <Input
                          value={floor?.floor_block}
                          placeholder="e.g. Block A"
                          onChange={(e) => {
                            updateFloor(index, "floor_block", e.target.value);
                            field.onChange(e.target.value);
                            form.clearErrors(`floors.${index}.floor_block`);
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Blueprint row */}
              <div className="flex items-center gap-3 pt-1">
                <span className="text-xs text-zinc-500 font-medium">
                  Blueprint
                </span>
                {floor?.floor_plan_url ? (
                  <div className="flex items-center gap-2">
                    <img
                      src={floor?.floor_plan_url}
                      alt="Blueprint"
                      className="h-10 w-10 object-cover rounded border cursor-pointer"
                      onClick={() =>
                        window.open(floor.floor_plan_url, "_blank")
                      }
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
                            This will remove the uploaded blueprint for this
                            floor.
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
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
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
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingIndex === index
                      ? "Uploading..."
                      : "Upload Blueprint"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
