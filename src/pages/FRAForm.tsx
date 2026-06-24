import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { createFRA, updateFRA, getFRA, getJobNumber } from "@/services/fra";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Loader2, UserCheck } from "lucide-react";
import { ProjectCustomerStep } from "@/components/fra/form/ProjectCustomerStep";
import { ProjectBuildingFloorStep } from "@/components/fra/form/ProjectBuildingFloorStep";
import { ProjectDetailsAssetsStep } from "@/components/fra/form/ProjectDetailsAssetsStep";
import { FRAAssignmentsStep } from "@/components/fra/form/FRAAssignmentsStep";
import { ProjectReviewStep } from "@/components/fra/form/ProjectReviewStep";
import { Users, Building2, Package, CheckSquare } from "lucide-react";

const fraSchema = z.object({
  job_number: z.string().optional(),
  customer: z.string().min(1, "Customer is required"),
  building: z.string().min(1, "Building is required"),
  floors: z.array(z.string()).min(1, "Select at least one floor"),
  fra_type: z.string().min(1, "FRA Type is required"),
  due_date: z.string().min(1, "Due date is required"),
  description: z.string().min(1, "Description is required"),
  action_required: z.string().min(1, "Action required is required"),
  documents: z.array(z.any()).default([]),
  assets_scope: z
    .array(
      z.object({
        asset: z.union([z.string(), z.number()]),
        surveyor: z.union([z.string(), z.number()]).optional().nullable(),
        due_date: z.string().optional().nullable(),
        status: z.string().default("draft"),
      }),
    )
    .min(1, "Select at least one asset"),

  // New Global Assignment Fields
  surveyor: z.union([z.string(), z.number()]).optional().nullable(),
  survey_date: z.string().optional().nullable(),

  status: z.string().default("draft"),
});

type FRAFormValues = z.infer<typeof fraSchema>;

const STEPS = [
  {
    label: "Customer",
    description: "Select customer",
    icon: Users,
    fields: ["customer"],
  },
  {
    label: "Building & Floor",
    description: "Select building",
    icon: Building2,
    fields: ["building", "floors"],
  },
  {
    label: "Details & Assets",
    description: "Assessment info",
    icon: Package,
    fields: [
      "fra_type",
      "due_date",
      "description",
      "action_required",
      "assets_scope",
    ],
  },
  {
    label: "Review",
    description: "Review and submit",
    icon: CheckSquare,
    fields: [],
  },
  {
    label: "Assignments",
    description: "Assign surveyor",
    icon: UserCheck,
    fields: ["surveyor", "survey_date"],
  },
];

const FRAForm = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return parseInt(params.get("step") || "0", 10);
  });
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const isEditing = !!id;

  const { data: fra, isLoading: fraLoading } = useQuery({
    queryKey: ["fra", id],
    queryFn: () => getFRA(id!),
    enabled: isEditing,
  });

  const { data: fraJobNumber } = useQuery({
    queryKey: ["fra-job-number"],
    queryFn: () => getJobNumber(),
    enabled: !isEditing,
  });

  const form = useForm<FRAFormValues>({
    resolver: zodResolver(fraSchema),
    defaultValues: {
      job_number: "",
      customer: "",
      building: "",
      floors: [],
      fra_type: "general_risk_assessment",
      due_date: "",
      description: "",
      action_required: "",
      documents: [],
      assets_scope: [],
      surveyor: "",
      survey_date: "",
      status: "draft",
    },
  });

  useEffect(() => {
    if (fra) {
      form?.reset({
        customer: fra.customer || "",
        building: fra.building || "",
        floors: fra.floors || [],
        fra_type: fra.fra_type || "general_risk_assessment",
        due_date: fra.due_date || "",
        description: fra.description || "",
        action_required: fra.action_required || "",
        documents: fra.documents || [],
        assets_scope: fra.assets_scope || [],
        surveyor: fra.surveyor || "",
        survey_date: fra.survey_date || "",
        job_number: fra.job_number || "",
        status: fra.status || "draft",
      });
    } else if (fraJobNumber && !isEditing) {
      form?.setValue("job_number", fraJobNumber.job_number);
    }
  }, [fra, fraJobNumber, form, isEditing]);

  const validateCurrentStep = async () => {
    const fields = STEPS[currentStep].fields as (keyof FRAFormValues)[];
    return await form?.trigger(fields);
  };

  const handleNext = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (currentStep === 2) {
      const assetsScope = form.getValues("assets_scope") || [];
      if (assetsScope.length === 0) {
        const assets =
          queryClient.getQueryData<any[]>([
            "assets",
            form.getValues("building"),
            form.getValues("floors"),
            form.getValues("fra_type"),
          ]) || [];

        if (assets.length > 0) {
          const dueDate =
            form.getValues("due_date") ||
            new Date().toISOString().split("T")[0];
          const newScope = assets.map((a: any) => ({
            asset: a.id,
            status: "draft",
            due_date: dueDate,
          }));
          form.setValue("assets_scope", newScope, { shouldValidate: true });
        }
      }
    }

    const isValid = await validateCurrentStep();
    if (isValid) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    const fields = STEPS[currentStep].fields as (keyof FRAFormValues)[];
    form?.clearErrors(fields);
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const onSubmit = async (data: FRAFormValues) => {
    // We only submit on the Review step (Index 3)
    if (currentStep < 3) {
      handleNext();
      return;
    }

    // If we are on the Review step or Assignments step, save the project
    setLoading(true);
    try {
      // Map frontend fields to backend fields
      const payload = {
        ...data,
        due_date: data.due_date
          ? format(new Date(data.due_date), "yyyy-MM-dd")
          : null,
        floors: data.floors || [],
        surveyor: data.surveyor || null,
        survey_date: data.survey_date
          ? format(new Date(data.survey_date), "yyyy-MM-dd")
          : null,
        status: currentStep === 4 ? "assigned" : "in_progress",
      };

      // Clean up UI-only fields
      delete (payload as any).hours;

      if (currentStep === 3) {
        if (isEditing) {
          await updateFRA(id!, payload);
          setCreatedId(id!);
          setIsSuccess(true);
        } else {
          const result = await createFRA(payload);
          toast({ title: "Project created successfully" });
          setCreatedId(result.id);
          setIsSuccess(true);
        }
      } else if (currentStep === 4) {
        // Handle saving from the Assignments step
        const savedId = id || createdId!;
        await updateFRA(savedId, payload);
        toast({ title: "Assignments saved successfully" });

        // Invalidate all relevant caches before navigating
        queryClient.invalidateQueries({ queryKey: ["fra", savedId] });
        queryClient.invalidateQueries({ queryKey: ["fras"] });
        queryClient.invalidateQueries({ queryKey: ["surveys"] });

        navigate(`/fra/${savedId}`);
        return; // Exit early as we already invalidated and navigated
      }

      const finalId = id || createdId;
      if (finalId) {
        queryClient.invalidateQueries({ queryKey: ["fra", finalId] });
      }
      queryClient.invalidateQueries({ queryKey: ["fras"] });
      queryClient.invalidateQueries({ queryKey: ["surveys"] });
    } catch (error: any) {
      if (error.data && typeof error.data === "object") {
        // Map backend field errors to React Hook Form
        Object.entries(error.data).forEach(([key, value]) => {
          form?.setError(key as any, {
            type: "manual",
            message: Array.isArray(value)
              ? value[0]
              : typeof value === "string"
                ? value
                : "Invalid value",
          });
        });
        toast({
          title: "Validation Error",
          description: "Please check the highlighted fields.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "An unexpected error occurred",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (isSuccess && createdId) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-20 px-4 space-y-6">
          <div className="bg-primary/10 p-6 rounded-full flex items-center justify-center">
            <CheckSquare className="h-12 w-12 text-primary" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold">
              Project Created Successfully!
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              The project has been created and is ready for further details.
            </p>
          </div>
          <div className="flex gap-4 mt-8">
            <Button variant="outline" onClick={() => navigate("/fra")}>
              Save Project
            </Button>
            <Button
              onClick={() => {
                setIsSuccess(false);
                setCurrentStep(4); // Go to Assignments step
                if (createdId)
                  navigate(`/fra/${createdId}/edit?step=4`, { replace: true });
              }}
            >
              Assign Project
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (isEditing && fraLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  const step = STEPS[currentStep];
  const StepIcon = step.icon;
  const isLastStep = currentStep === STEPS.length - 1;

  return (
    <AppLayout>
      <div className="space-y-6 pb-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">
                {isEditing ? "Edit Project" : "New Project"}
              </h1>
              <p className="text-muted-foreground text-sm font-medium">
                {currentStep < 4 ? `Step ${currentStep + 1} of 4` : "Step 5"}:{" "}
                {step.label}
              </p>
            </div>
          </div>
        </div>

        <Form {...form}>
          <form
            onSubmit={form?.handleSubmit(onSubmit, (err) =>
              console.log("FORM ERRORS:", err),
            )}
          >
            <Card>
              <CardHeader className="pb-4 border-b mb-6">
                <CardTitle className="text-base flex items-center gap-2">
                  <div className="bg-primary/10 p-2 rounded-full">
                    <StepIcon className="h-4 w-4 text-primary" />
                  </div>
                  {step.label}
                </CardTitle>
                <CardDescription>{step.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {currentStep === 0 && <ProjectCustomerStep form={form} />}
                {currentStep === 1 && <ProjectBuildingFloorStep form={form} />}
                {currentStep === 2 && <ProjectDetailsAssetsStep form={form} />}
                {currentStep === 3 && (
                  <ProjectReviewStep
                    form={form}
                    onSubmit={form?.handleSubmit((data) => onSubmit(data))}
                    onAssign={form?.handleSubmit(async (data) => {
                      // Submit first, then set up for assignment
                      setLoading(true);
                      try {
                        const payload = {
                          ...data,
                          due_date: data.due_date
                            ? format(new Date(data.due_date), "yyyy-MM-dd")
                            : null,
                          floors: data.floors || [],
                          surveyor: data.surveyor || null,
                          survey_date: data.survey_date
                            ? format(new Date(data.survey_date), "yyyy-MM-dd")
                            : null,
                          status: "draft",
                        };
                        delete (payload as any).hours;

                        let savedId = id;
                        if (isEditing) {
                          await updateFRA(id!, payload);
                        } else {
                          const result = await createFRA(payload);
                          setCreatedId(result.id);
                          savedId = result.id;
                        }

                        if (savedId) {
                          queryClient.invalidateQueries({
                            queryKey: ["fra", savedId],
                          });
                        }
                        queryClient.invalidateQueries({ queryKey: ["fras"] });
                        queryClient.invalidateQueries({
                          queryKey: ["surveys"],
                        });

                        // Proceed to assignment step instead of success screen
                        setIsSuccess(false);
                        setCurrentStep(4);
                        if (savedId)
                          navigate(`/fra/${savedId}/edit?step=4`, {
                            replace: true,
                          });
                      } catch (error: any) {
                        toast({
                          title: "Error",
                          description: error.message,
                          variant: "destructive",
                        });
                      } finally {
                        setLoading(false);
                      }
                    })}
                  />
                )}
                {currentStep === 4 && <FRAAssignmentsStep form={form} />}
              </CardContent>
            </Card>

            {/* Global Error Summary for all steps */}
            {Object.keys(form?.formState.errors).length > 0 && (
              <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-sm font-semibold text-destructive mb-2">
                  Please fix the following errors before creating the project:
                </p>
                <ul className="list-disc list-inside space-y-1">
                  {Object.entries(form?.formState.errors).map(
                    ([key, error]: [string, any]) => {
                      const fieldLabel = key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (l) => l.toUpperCase());
                      return (
                        <li key={key} className="text-xs text-destructive">
                          <span className="font-medium">{fieldLabel}:</span>{" "}
                          {error.message}
                        </li>
                      );
                    },
                  )}
                </ul>
              </div>
            )}

            <div className="flex justify-between pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={currentStep === 0 ? () => navigate(-1) : handleBack}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {currentStep === 0 ? "Cancel" : "Back"}
              </Button>
              {currentStep !== 3 &&
                (isLastStep ? (
                  <Button type="submit" disabled={loading}>
                    {loading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {loading ? "Confirming Assignment" : "Confirm Assignment"}
                  </Button>
                ) : (
                  <Button type="button" onClick={handleNext}>
                    Next Step
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ))}
            </div>
          </form>
        </Form>
      </div>
    </AppLayout>
  );
};

export default FRAForm;
