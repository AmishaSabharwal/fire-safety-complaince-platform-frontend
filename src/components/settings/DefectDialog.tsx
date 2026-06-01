import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const COMPONENTS = [
  "Door Closer",
  "Door Leaf",
  "Frame Assembly",
  "Gaps",
  "Glass Panel",
  "Hinges",
  "Ironmongery",
  "Locks & Handles",
  "Smoke Seals",
] as const;

const formSchema = z
  .object({
    defect_name: z.string().min(1, "Defect name is required").max(200),
    component: z.string().min(1, "Component is required"),
    severity: z.enum(["critical", "major", "minor"]),
    description: z.string().max(1000).optional().nullable(),
    remediation_action: z.string().max(1000).optional().nullable(),
    regulatory_reference: z.string().max(200).optional().nullable(),
    estimated_cost_min: z.coerce.number().min(0).optional().nullable(),
    estimated_cost_max: z.coerce.number().min(0).optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.estimated_cost_min && data.estimated_cost_max) {
        return data.estimated_cost_max >= data.estimated_cost_min;
      }
      return true;
    },
    {
      message: "Max cost must be greater than or equal to min cost",
      path: ["estimated_cost_max"],
    },
  );

type FormValues = z.infer<typeof formSchema>;

interface DefectRecord {
  id: string;
  defect_name: string;
  component: string;
  severity: string;
  description?: string | null;
  remediation_action?: string | null;
  regulatory_reference?: string | null;
  estimated_cost_min?: string | number | null;
  estimated_cost_max?: string | number | null;
}

interface DefectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defect?: DefectRecord | null;
  onSubmit: (values: FormValues) => void;
  isLoading?: boolean;
}

export function DefectDialog({
  open,
  onOpenChange,
  defect,
  onSubmit,
  isLoading,
}: DefectDialogProps) {
  const isEditing = !!defect;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      defect_name: "",
      component: "",
      severity: "minor",
      description: "",
      remediation_action: "",
      regulatory_reference: "",
      estimated_cost_min: null,
      estimated_cost_max: null,
    },
  });

  useEffect(() => {
    if (defect) {
      form.reset({
        defect_name: defect.defect_name,
        component: defect.component,
        severity: defect.severity,
        description: defect.description || "",
        remediation_action: defect.remediation_action || "",
        regulatory_reference: defect.regulatory_reference || "",
        estimated_cost_min: defect.estimated_cost_min
          ? Number(defect.estimated_cost_min)
          : null,
        estimated_cost_max: defect.estimated_cost_max
          ? Number(defect.estimated_cost_max)
          : null,
      });
    } else {
      form.reset({
        defect_name: "",
        component: "",
        severity: "minor",
        description: "",
        remediation_action: "",
        regulatory_reference: "",
        estimated_cost_min: null,
        estimated_cost_max: null,
      });
    }
  }, [defect, form]);

  const handleSubmit = (values: FormValues) => {
    onSubmit(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Defect" : "Add New Defect"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="defect_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Defect Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Missing intumescent strips"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="component"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Component *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select component" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {COMPONENTS.map((comp) => (
                          <SelectItem key={comp} value={comp}>
                            {comp}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Severity *</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex gap-4 pt-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="critical" id="critical" />
                          <Label
                            htmlFor="critical"
                            className="text-destructive font-medium"
                          >
                            Critical
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="major" id="major" />
                          <Label
                            htmlFor="major"
                            className="text-amber-600 font-medium"
                          >
                            Major
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="minor" id="minor" />
                          <Label
                            htmlFor="minor"
                            className="text-muted-foreground font-medium"
                          >
                            Minor
                          </Label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the defect..."
                      className="resize-none"
                      rows={3}
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="remediation_action"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Remediation Action</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe how to fix this defect..."
                      className="resize-none"
                      rows={3}
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="regulatory_reference"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Regulatory Reference</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., BS EN 1154, BS 476-22"
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="estimated_cost_min"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estimated Cost (Min) £</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0.00"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          field.onChange(value === "" ? null : Number(value));
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="estimated_cost_max"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estimated Cost (Max) £</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0.00"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          field.onChange(value === "" ? null : Number(value));
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading
                  ? "Saving..."
                  : isEditing
                    ? "Update Defect"
                    : "Add Defect"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
