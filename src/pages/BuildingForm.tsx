import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { getBuilding, createBuilding, updateBuilding, getReferenceCode } from "@/services/buildings";
import { listFloors, createFloor } from "@/services/floors";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Loader2, Building2, User, Layers, FileText } from "lucide-react";
import { CustomerFormStepper } from "@/components/customers/form/CustomerFormStepper";
import { BuildingInfoStep } from "@/components/buildings/form/BuildingInfoStep";
import { ResponsiblePersonStep } from "@/components/buildings/form/ResponsiblePersonStep";
import { FloorsStep, type FloorEntry } from "@/components/buildings/form/FloorsStep";
import { BuildingNotesStep } from "@/components/buildings/form/BuildingNotesStep";

const buildingSchema = z?.object({
  name: z?.string()?.optional(),
  address: z?.string()?.optional(),
  reference_code: z?.string()?.optional(),
  building_type: z?.string()?.optional(),
  total_floors: z?.coerce.number()?.optional(),
  responsible_person_name: z?.string()?.optional(),
  responsible_person_email: z?.string()?.optional(),
  responsible_person_phone: z?.string()?.optional(),
  access_instructions: z?.string()?.optional(),
  notes: z?.string()?.optional(),
});

type BuildingFormValues = z.infer<typeof buildingSchema>;

const STEPS = [
  { label: "Building", description: "Building information", icon: Building2, fields: ["name", "address", "reference_code", "building_type", "total_floors"] },
  { label: "Contact", description: "Responsible person", icon: User, fields: ["responsible_person_name", "responsible_person_email", "responsible_person_phone", "access_instructions"] },
  { label: "Floors", description: "Configure floors", icon: Layers, fields: [] },
  { label: "Notes", description: "Additional notes", icon: FileText, fields: ["notes", "customer"] },
];

const BuildingForm = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [floors, setFloors] = useState<FloorEntry[]>([]);
  const isEditing = !!id;

  const customerId = searchParams.get("customerId");

  const { data: building, isLoading: buildingLoading } = useQuery({
    queryKey: ["building", id],
    queryFn: () => getBuilding(id!),
    enabled: isEditing,
  });

  const { data: existingFloors } = useQuery({
    queryKey: ["building-floors", id],
    queryFn: () => listFloors({ building: id }),
    enabled: isEditing,
  });

  const resolvedCustomerId = isEditing ? building?.customer : customerId;

  const form = useForm<BuildingFormValues>({
    defaultValues: {
      name: "", address: "", reference_code: "", building_type: "",
      total_floors: 1, responsible_person_name: "", responsible_person_email: "",
      responsible_person_phone: "", access_instructions: "", notes: "",
    },
  });

  useEffect(() => {
  const fetchReferenceCode = async () => {
    try {
      const referenceCodeData = await getReferenceCode();
      form?.setValue(
        "reference_code",
        referenceCodeData?.reference_code || ""
      );
    } catch (err) {
      console.error("Failed to fetch reference code:", err);
    }
  };

  fetchReferenceCode();
}, [form]);

  useEffect(() => {
    if (building) {
      form?.reset({
        name: building?.name || "",
        address: building?.address || "",
        reference_code: building?.reference_code || "",
        building_type: building?.building_type || "",
        total_floors: building?.total_floors || 1,
        responsible_person_name: building?.responsible_person_name || "",
        responsible_person_email: building?.responsible_person_email || "",
        responsible_person_phone: building?.responsible_person_phone || "",
        access_instructions: building?.access_instructions || "",
        notes: building?.notes || "",
      });
    }
  }, [building, form]);

  useEffect(() => {
    if (existingFloors && existingFloors?.length > 0) {
      setFloors(existingFloors?.map(f => ({
        id: f.id,
        name: f?.name,
        floor_number: f?.floor_number,
        block: (f as any).block || "",
        notes: f?.notes || "",
        floor_plan_url: f?.floor_plan_url || undefined,
      })));
    }
  }, [existingFloors]);

  // Auto-generate default floors when total_floors changes (new building only)
  const totalFloors = form?.watch("total_floors");
  useEffect(() => {
    if (!isEditing && totalFloors > 0 && floors.length === 0) {
      const defaultFloors: FloorEntry[] = [];
      for (let i = 0; i < totalFloors; i++) {
        defaultFloors.push({ name: i === 0 ? "Ground Floor" : `Floor ${i}`, floor_number: i, block: "", notes: "" });
      }
      setFloors(defaultFloors);
    }
  }, [totalFloors, isEditing]);

  // Mutation for updating building data
  const updateMutation = useMutation({
    mutationFn: async (data: BuildingFormValues) => {
      const payload = {
        name: data?.name,
        address: data?.address,
        reference_code: data?.reference_code || null,
        building_type: data?.building_type || null,
        total_floors: data?.total_floors,
        responsible_person_name: data?.responsible_person_name || null,
        responsible_person_email: data?.responsible_person_email || null,
        responsible_person_phone: data?.responsible_person_phone || null,
        access_instructions: data?.access_instructions || null,
        notes: data?.notes || null,
      };
      await updateBuilding(id!, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["building", id] });
      form?.clearErrors();
    },
    onError: (err: any) => {
      const fieldErrors = err?.data;
      if (fieldErrors) {
        form?.clearErrors();
        Object.entries(fieldErrors).forEach(([field, messages]) => {
          form?.setError(field as any, {
            type: "server",
            message: (messages as string[])[0],
          });
        });
      }
    },
  });

  const validateCurrentStep = async () => {
    const fields = STEPS[currentStep].fields as (keyof BuildingFormValues)[];
    if (fields.length === 0) return true; // Floors step has no form fields
    return await form?.trigger(fields);
  };

  const processStep = async () => {
    const isValid = await validateCurrentStep();
    if (!isValid) return false;

    try {
      const data = form?.getValues();

      let buildingId: string;

      if (isEditing) {
        await updateMutation.mutateAsync(data);
        buildingId = id!;
      } else {
        const newBuilding = await createBuilding(data);
        buildingId = newBuilding?.id;
      }

      form?.clearErrors();
      return true;

    } catch (err: any) {
      const fieldErrors = err?.data;

      if (fieldErrors) {
        form?.clearErrors();

        Object.entries(fieldErrors).forEach(([field, messages]) => {
          form?.setError(field as any, {
            type: "server",
            message: (messages as string[])[0],
          });
        });

        // move to step with error
        const errorFields = Object.keys(fieldErrors);

        //  check if error belongs to CURRENT STEP
        const currentStepFields = STEPS[currentStep].fields;

        const hasErrorInCurrentStep = currentStepFields?.some((f) =>
          errorFields?.includes(f)
        );

        // if current step has error → DO NOTHING (stay here)
        if (hasErrorInCurrentStep) {
          return;
        }

        // if no error in current step → still allow next
        if (currentStep < STEPS.length - 1) {
          setCurrentStep((prev) => prev + 1);
        }
      }

      return false;
    }
  };

  const handleNext = async () => {
    const success = await processStep();
    if (success) {
      setCurrentStep((prev) => prev + 1);
    }
  };


  useEffect(() => {
    form?.clearErrors();       // remove old errors
  }, [currentStep]);

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const handleStepClick = async (step: number) => {
    if (step < currentStep) {
      setCurrentStep(step);
    } else if (step > currentStep) {
      const success = await processStep();
      if (success) {
        setCurrentStep(step);
      }
    }
  };

  const onSubmit = async (data: BuildingFormValues) => {
    if (!resolvedCustomerId) {
      toast({ title: "Error", description: "Customer ID is missing", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: data?.name,
        address: data?.address,
        customer: resolvedCustomerId,
        reference_code: data?.reference_code || null,
        building_type: data?.building_type || null,
        total_floors: data?.total_floors,
        responsible_person_name: data?.responsible_person_name || null,
        responsible_person_email: data?.responsible_person_email || null,
        responsible_person_phone: data?.responsible_person_phone || null,
        access_instructions: data?.access_instructions || null,
        notes: data?.notes || null,
      };

      let buildingId: string;

      if (isEditing) {
        await updateBuilding(id!, payload);
        buildingId = id!;
      } else {
        const newBuilding = await createBuilding(payload);
        buildingId = newBuilding?.id;
      }

      // Insert floors
      if (floors.length > 0) {
        for (const f of floors) {
          await createFloor({
            building: buildingId,
            name: f?.name,
            floor_number: f?.floor_number,
            block: f?.block,
            notes: f?.notes,
            floor_plan_url: f?.floor_plan_url,
          });
        }
      }

      // Invalidate all related queries to ensure fresh data on navigation
      await queryClient.invalidateQueries({ queryKey: ["building", buildingId] });
      await queryClient.invalidateQueries({ queryKey: ["building-floors", buildingId] });
      await queryClient.invalidateQueries({ queryKey: ["buildings"] });
      await queryClient.invalidateQueries({ queryKey: ["customer-buildings"] });

      toast({ title: isEditing ? "Building updated successfully" : "Building created successfully" });
      navigate(`/buildings/${buildingId}`);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (isEditing && buildingLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  const step = STEPS[currentStep];
  const StepIcon = step?.icon;
  const isLastStep = currentStep === STEPS?.length - 1;

  return (
    <AppLayout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {isEditing ? "Edit Building" : "New Building"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {isEditing ? `Editing ${building?.name}` : "Create a new building"}
            </p>
          </div>
        </div>

        <CustomerFormStepper
          steps={STEPS}
          currentStep={currentStep}
          onStepClick={handleStepClick}
        />

        <Form {...form}>
          <form onSubmit={form?.handleSubmit(onSubmit)}>
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <StepIcon className="h-4 w-4" /> {step.label}
                </CardTitle>
                <CardDescription>{step.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {currentStep === 0 && <BuildingInfoStep form={form} />}
                {currentStep === 1 && <ResponsiblePersonStep form={form} />}
                {currentStep === 2 && <FloorsStep floors={floors} onFloorsChange={setFloors} />}
                {currentStep === 3 && <BuildingNotesStep form={form} />}
              </CardContent>
            </Card>

            <div className="flex justify-between pt-6 pb-6">
              <Button
                type="button"
                variant="outline"
                onClick={currentStep === 0 ? () => navigate(-1) : handleBack}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {currentStep === 0 ? "Cancel" : "Back"}
              </Button>
              {isLastStep ? (
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEditing ? "Update Building" : "Create Building"}
                </Button>
              ) : (
                <Button type="button" onClick={handleNext}>
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>
          </form>
        </Form>
      </div>
    </AppLayout>
  );
};

export default BuildingForm;
