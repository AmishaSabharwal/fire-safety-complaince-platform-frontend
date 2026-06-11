import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import {
  getBuilding,
  createBuilding,
  updateBuilding,
  getReferenceCode,
} from "@/services/buildings";
import { listFloors, createFloor } from "@/services/floors";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Building2,
  User,
  Layers,
  FileText,
  Check,
} from "lucide-react";
import { BuildingInfoStep } from "@/components/buildings/form/BuildingInfoStep";
import { ResponsiblePersonStep } from "@/components/buildings/form/ResponsiblePersonStep";
import {
  FloorsStep,
  type FloorEntry,
} from "@/components/buildings/form/FloorsStep";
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
  floors: z
    .array(
      z.object({
        floor_name: z.string().optional(),
        floor_number: z.coerce.number().optional(),
        floor_block: z.string().optional(),
        floor_plan_url: z.string().optional(),
      }),
    )
    .optional(),
});

type BuildingFormValues = z.infer<typeof buildingSchema>;

const STEPS = [
  {
    label: "Building",
    description: "Building information",
    icon: Building2,
    fields: [
      "name",
      "address",
      "reference_code",
      "building_type",
      "total_floors",
    ],
  },
  {
    label: "Contact",
    description: "Responsible person",
    icon: User,
    fields: [
      "responsible_person_name",
      "responsible_person_email",
      "responsible_person_phone",
      "access_instructions",
    ],
  },
  {
    label: "Floors",
    description: "Configure floors",
    icon: Layers,
    fields: [],
  },
  {
    label: "Notes",
    description: "Additional notes",
    icon: FileText,
    fields: ["notes", "customer"],
  },
];

const BuildingForm = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [animating, setAnimating] = useState(false);
  const [slideDirection, setSlideDirection] = useState<"left" | "right">(
    "right",
  );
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
      name: "",
      address: "",
      reference_code: "",
      building_type: "",
      total_floors: 1,
      responsible_person_name: "",
      responsible_person_email: "",
      responsible_person_phone: "",
      access_instructions: "",
      notes: "",
      floors: [
        {
          floor_name: "",
          floor_number: null,
          floor_block: "",
        },
      ],
    },
  });

  useEffect(() => {
    const fetchReferenceCode = async () => {
      try {
        const referenceCodeData = await getReferenceCode();
        form?.setValue(
          "reference_code",
          referenceCodeData?.reference_code || "",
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
      setFloors(
        existingFloors?.map((f) => ({
          id: f.id,
          floor_name: f?.floor_name,
          floor_number: f?.floor_number,
          floor_block: (f as any).floor_block || "",
          notes: f?.notes || "",
          floor_plan_url: f?.floor_plan_url || undefined,
        })),
      );
    }
  }, [existingFloors]);

  const totalFloors = form?.watch("total_floors");
  useEffect(() => {
    if (!isEditing && totalFloors > 0 && floors.length === 0) {
      const defaultFloors: FloorEntry[] = [];
      for (let i = 0; i < totalFloors; i++) {
        defaultFloors.push({
          floor_name: i === 0 ? "" : `Floor ${i}`,
          floor_number: i,
          floor_block: "",
          notes: "",
        });
      }
      setFloors(defaultFloors);
    }
  }, [totalFloors, isEditing]);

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
    if (fields.length === 0) return true;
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
      } else if (currentStep === 2) {
        const buildingId = form.getValues("building_id" as any);

        if (floors.length === 0) {
          toast({
            title: "Floors required",
            description: "Please add at least one floor before proceeding.",
            variant: "destructive",
          });
          return false;
        }

        try {
          await createFloor(
            floors.map((f) => ({
              building: buildingId,
              floor_name: f.floor_name,
              floor_number: f.floor_number,
              floor_block: f.floor_block,
              notes: f.notes ?? "",
              floor_plan_url: f.floor_plan_url ?? "",
            })),
          );
        } catch (floorError: any) {
          const fieldErrors = floorError?.data;

          if (fieldErrors && Array.isArray(fieldErrors)) {
            fieldErrors.forEach((floorErrors: any, index: number) => {
              if (!floorErrors) return;
              Object.entries(floorErrors).forEach(([field, messages]) => {
                // sets error directly on the form field — highlights it in UI
                form.setError(`floors.${index}.${field}` as any, {
                  type: "server",
                  message: (messages as string[])[0],
                });
              });
            });

            // show a general toast too
            toast({
              title: "Please fix floor errors",
              description:
                "Some floors have validation errors. Please review them.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Error",
              description: floorError?.message ?? "Failed to save floors.",
              variant: "destructive",
            });
          }
          return false;
        }
      } else {
        const existingBuildingId = form.getValues("building_id" as any);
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

        if (existingBuildingId) {
          await updateBuilding(existingBuildingId, payload);
          buildingId = existingBuildingId;
        } else {
          const newBuilding = await createBuilding(payload);
          buildingId = newBuilding?.id;
          form.setValue("building_id" as any, buildingId);
        }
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

        const errorFields = Object.keys(fieldErrors);
        const currentStepFields = STEPS[currentStep].fields;
        const hasErrorInCurrentStep = currentStepFields?.some((f) =>
          errorFields?.includes(f),
        );

        if (hasErrorInCurrentStep) return;
        if (currentStep < STEPS.length - 1) setCurrentStep((prev) => prev + 1);
      }

      return false;
    }
  };

  const transitionTo = (nextStep: number, direction: "left" | "right") => {
    setAnimating(true);
    setSlideDirection(direction);
    setTimeout(() => {
      setCurrentStep(nextStep);
      setAnimating(false);
    }, 220);
  };

  const handleNext = async () => {
    const success = await processStep();
    if (success) {
      setCompletedSteps((prev) => new Set([...prev, currentStep]));
      transitionTo(currentStep + 1, "right");
    }
  };

  useEffect(() => {
    form?.clearErrors();
  }, [currentStep]);

  const handleBack = () => {
    if (currentStep > 0) transitionTo(currentStep - 1, "left");
  };

  const handleStepClick = async (step: number) => {
    if (step < currentStep) {
      transitionTo(step, "left");
    } else if (step > currentStep) {
      const success = await processStep();
      if (success) {
        setCompletedSteps((prev) => new Set([...prev, currentStep]));
        transitionTo(step, "right");
      }
    }
  };

  const onSubmit = async (data: BuildingFormValues) => {
    if (!resolvedCustomerId) {
      toast({
        title: "Error",
        description: "Customer ID is missing",
        variant: "destructive",
      });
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
      const existingBuildingId = form.getValues("building_id" as any);

      if (isEditing) {
        await updateBuilding(id!, payload);
        buildingId = id!;
      } else if (existingBuildingId) {
        await updateBuilding(existingBuildingId, payload);
        buildingId = existingBuildingId;
      } else {
        const newBuilding = await createBuilding(payload);
        buildingId = newBuilding?.id;
      }

      if (floors.length > 0) {
        for (const f of floors) {
          await createFloor({
            building: buildingId,
            floor_name: f.floor_name,
            floor_number: f?.floor_number,
            block: f.floor_block,
            notes: f?.notes,
            floor_plan_url: f?.floor_plan_url,
          });
        }
      }

      await queryClient.invalidateQueries({
        queryKey: ["building", buildingId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["building-floors", buildingId],
      });
      await queryClient.invalidateQueries({ queryKey: ["buildings"] });
      await queryClient.invalidateQueries({ queryKey: ["customer-buildings"] });

      toast({
        title: isEditing
          ? "Building updated successfully"
          : "Building created successfully",
      });
      navigate(`/buildings/${buildingId}`);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (isEditing && buildingLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-6 w-6 rounded-full border-2 border-zinc-300 border-t-zinc-800 animate-spin" />
            <p className="text-sm text-zinc-400">Loading building…</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  const step = STEPS[currentStep];
  const StepIcon = step?.icon;
  const isLastStep = currentStep === STEPS?.length - 1;
  const progressPercent = Math.round((currentStep / (STEPS.length - 1)) * 100);

  return (
    <AppLayout>
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(28px); }
          to   { opacity: 1; transform: translateX(0);    }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-28px); }
          to   { opacity: 1; transform: translateX(0);     }
        }
        @keyframes fadeOut {
          from { opacity: 1; }
          to   { opacity: 0; }
        }
        .step-enter-right { animation: slideInRight 0.22s cubic-bezier(0.25,0.46,0.45,0.94) forwards; }
        .step-enter-left  { animation: slideInLeft  0.22s cubic-bezier(0.25,0.46,0.45,0.94) forwards; }
        .step-exit        { animation: fadeOut      0.18s ease forwards; }
      `}</style>

      <div className="min-h-screen bg-[#f8f8f7] py-8 px-4">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* ── Page Header ─────────────────────────────────────────────── */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center justify-center h-8 w-8 rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50 transition-colors shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-zinc-900 leading-tight">
                {isEditing ? "Edit Building" : "New Building"}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isEditing
                  ? `Editing ${building?.name}`
                  : "Create a new building"}
              </p>
            </div>
          </div>

          {/* ── Enhanced Stepper ────────────────────────────────────────── */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm px-6 py-5">
            {/* Progress bar */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Step {currentStep + 1} of {STEPS.length}
                </span>
                <span className="text-[11px] font-semibold text-zinc-500">
                  {progressPercent}% complete
                </span>
              </div>
              <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-zinc-900 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Step indicators */}
            <div className="relative flex items-start justify-between">
              {/* Connecting line behind steps */}
              <div
                className="absolute top-4 left-0 right-0 h-px bg-zinc-100 z-0"
                style={{ left: "2rem", right: "2rem" }}
              />

              {STEPS.map((s, index) => {
                const isCompleted = completedSteps.has(index);
                const isActive = index === currentStep;
                const isPast = index < currentStep;
                const Icon = s.icon;

                return (
                  <button
                    key={index}
                    onClick={() => handleStepClick(index)}
                    disabled={
                      index > currentStep && !completedSteps.has(index - 1)
                    }
                    className="relative z-10 flex flex-col items-center gap-2 group flex-1 disabled:cursor-not-allowed"
                  >
                    {/* Circle */}
                    <div
                      className={`
                        flex items-center justify-center h-8 w-8 rounded-full border-2 text-sm font-semibold
                        transition-all duration-300 ease-out
                        ${
                          isCompleted || isPast
                            ? "bg-zinc-900 border-zinc-900 text-white"
                            : isActive
                              ? "bg-white border-zinc-900 text-zinc-900 shadow-[0_0_0_4px_rgba(0,0,0,0.06)]"
                              : "bg-white border-zinc-200 text-zinc-400 group-hover:border-zinc-400 group-hover:text-zinc-600"
                        }
                      `}
                    >
                      {isCompleted || isPast ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : (
                        <span className="text-xs">{index + 1}</span>
                      )}
                    </div>

                    {/* Label */}
                    <div className="text-center">
                      <div
                        className={`text-xs font-semibold transition-colors duration-200 ${
                          isActive
                            ? "text-zinc-900"
                            : isPast || isCompleted
                              ? "text-zinc-600"
                              : "text-zinc-400"
                        }`}
                      >
                        {s.label}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5 hidden sm:block leading-tight max-w-[80px]">
                        {s.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Form Card ───────────────────────────────────────────────── */}
          <Form {...form}>
            <form onSubmit={form?.handleSubmit(onSubmit)}>
              <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
                {/* Card header */}
                <div className="flex items-center gap-3 px-6 py-4 border-b border-zinc-100 bg-zinc-50/50">
                  <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-zinc-900 text-white">
                    <StepIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-900">
                      {step?.label}
                    </div>
                    <div className="text-xs text-zinc-400">
                      {step?.description}
                    </div>
                  </div>
                </div>

                {/* Animated step content */}
                <div className="overflow-hidden">
                  <div
                    key={currentStep}
                    className={
                      animating
                        ? "step-exit"
                        : slideDirection === "right"
                          ? "step-enter-right"
                          : "step-enter-left"
                    }
                  >
                    <div className="px-6 py-6">
                      {currentStep === 0 && <BuildingInfoStep form={form} />}
                      {currentStep === 1 && (
                        <ResponsiblePersonStep form={form} />
                      )}
                      {currentStep === 2 && (
                        <FloorsStep
                          form={form}
                          floors={floors}
                          onFloorsChange={setFloors}
                        />
                      )}
                      {currentStep === 3 && <BuildingNotesStep form={form} />}
                    </div>
                  </div>
                </div>

                {/* Footer navigation — inside the card */}
                <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-zinc-100 bg-zinc-50/30">
                  <button
                    type="button"
                    onClick={
                      currentStep === 0 ? () => navigate(-1) : handleBack
                    }
                    className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-800 border border-zinc-200 bg-white hover:bg-zinc-50 rounded-lg px-4 py-2 transition-all font-medium shadow-sm"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {currentStep === 0 ? "Cancel" : "Back"}
                  </button>

                  {/* Step dots */}
                  <div className="flex items-center gap-1.5">
                    {STEPS.map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-full transition-all duration-300 ${
                          i === currentStep
                            ? "w-4 h-1.5 bg-zinc-900"
                            : i < currentStep
                              ? "w-1.5 h-1.5 bg-zinc-400"
                              : "w-1.5 h-1.5 bg-zinc-200"
                        }`}
                      />
                    ))}
                  </div>

                  {isLastStep ? (
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex items-center gap-1.5 text-sm font-medium bg-zinc-900 hover:bg-zinc-700 text-white rounded-lg px-5 py-2 transition-all shadow-sm disabled:opacity-60"
                    >
                      {loading && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      {isEditing ? "Update Building" : "Create Building"}
                      {!loading && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex items-center gap-1.5 text-sm font-medium bg-zinc-900 hover:bg-zinc-700 text-white rounded-lg px-5 py-2 transition-all shadow-sm"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </AppLayout>
  );
};

export default BuildingForm;
