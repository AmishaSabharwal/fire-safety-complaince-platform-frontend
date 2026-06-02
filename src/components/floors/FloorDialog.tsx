import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  createFloor,
  getFloorFormMetadata,
  updateFloor,
} from "@/services/floors";
import type { Floor } from "@/services/floors";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const floorSchema = z?.object({
  name: z?.string()?.optional(),
  floor_number: z.preprocess(
    (value) => (value === "" || value == null ? undefined : Number(value)),
    z.number().optional(),
  ),
  block: z?.string()?.optional(),
  zone: z?.string()?.optional(),
  notes: z?.string()?.optional(),
});

type FloorFormValues = z.infer<typeof floorSchema>;

interface FloorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  buildingId: string;
  floor?: Floor;
}

export const FloorDialog = ({
  open,
  onOpenChange,
  onSuccess,
  buildingId,
  floor,
}: FloorDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [floorNumberPlaceholder, setFloorNumberPlaceholder] = useState("");
  const { toast } = useToast();
  const isEditing = !!floor;

  const form = useForm<FloorFormValues>({
    resolver: zodResolver(floorSchema),
    defaultValues: {
      name: floor?.floor_name || "",
      floor_number: floor?.floor_number,
      block: floor?.block || "",
      zone: floor?.zone || "",
      notes: floor?.notes || "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: floor?.floor_name || "",
      floor_number: floor?.floor_number,
      block: floor?.block || "",
      zone: floor?.zone || "",
      notes: floor?.notes || "",
    });

    getFloorFormMetadata()
      .then((metadata) => {
        setFloorNumberPlaceholder(
          metadata?.fields?.floor_number?.placeholder || "",
        );
      })
      .catch(() => {
        setFloorNumberPlaceholder("");
      });
  }, [floor, form, open]);

  const onSubmit = async (data: FloorFormValues) => {
    setLoading(true);
    try {
      const payload: any = {
        floor_name: data?.name,
        name: data?.name,
        floor_number: data?.floor_number,
        block: data?.block || null,
        floor_block: data?.block || null,
        zone: data?.zone || null,
        notes: data?.notes || null,
        building: buildingId,
      };

      if (isEditing) {
        await updateFloor(floor!.id, payload);
        toast({ title: "Floor updated successfully" });
      } else {
        await createFloor(payload);
        toast({ title: "Floor created successfully" });
      }
      onSuccess();
      form?.reset();
    } catch (error: any) {
      const fieldErrors = error?.data;

      if (fieldErrors) {
        Object.entries(fieldErrors).forEach(([field, messages]) => {
          const formField = field === "floor_name" ? "name" : field;
          form?.setError(formField as keyof FloorFormValues, {
            type: "server",
            message: (messages as string[])[0],
          });
        });
        return;
      }

      // fallback generic error
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Floor" : "Add Floor"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form?.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form?.control}
                name="floor_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Floor Number *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={floorNumberPlaceholder}
                        {...field}
                        value={field.value ?? ""}
                        onChange={(event) => field.onChange(event.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form?.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Floor Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ground Floor" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form?.control}
                name="block"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Block / Section</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Block A, Wing B" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form?.control}
                name="zone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zone / Core</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Core A, East Wing" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form?.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any notes about this floor..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
