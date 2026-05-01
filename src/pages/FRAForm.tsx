import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { createFRA, updateFRA, getFRA } from "@/services/fra";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Loader2, Target, FileEdit, UserCheck } from "lucide-react";
import { CustomerFormStepper } from "@/components/customers/form/CustomerFormStepper";
import { FRAScopeStep } from "@/components/fra/form/FRAScopeStep";
import { FRADetailsStep } from "@/components/fra/form/FRADetailsStep";
import { FRAAssignmentsStep } from "@/components/fra/form/FRAAssignmentsStep";

const fraSchema = z.object({
  customer: z.string().min(1, "Customer is required"),
  building: z.string().min(1, "Building is required"),
  floors: z.array(z.string()).min(1, "Select at least one floor"),
  fra_type: z.string().min(1, "FRA Type is required"),
  survey_type: z.string().min(1, "Survey Type is required"),
  due_date: z.string().min(1, "Due date is required"),
  description: z.string().min(1, "Description is required"),
  action_required: z.string().min(1, "Action required is required"),
  rlo_required: z.boolean().default(false),
  documents: z.array(z.any()).default([]),
  assets_scope: z.array(z.object({
    asset: z.string(),
    surveyor: z.string().optional().nullable(),
    due_date: z.string(),
    status: z.string().default("draft"),
  })).min(1, "Select at least one asset"),
  status: z.string().default("draft"),
});

type FRAFormValues = z.infer<typeof fraSchema>;

const STEPS = [
  { label: "Scope", description: "Select customer, building & assets", icon: Target, fields: ["customer", "building", "floors", "assets_scope"] },
  { label: "Details", description: "Assessment information", icon: FileEdit, fields: ["fra_type", "survey_type", "due_date", "description", "action_required", "rlo_required", "documents"] },
  { label: "Assignments", description: "Assign surveyors to assets", icon: UserCheck, fields: ["assets_scope"] },
];

const FRAForm = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const isEditing = !!id;

  const { data: fra, isLoading: fraLoading } = useQuery({
    queryKey: ["fra", id],
    queryFn: () => getFRA(id!),
    enabled: isEditing,
  });

  const form = useForm<FRAFormValues>({
    resolver: zodResolver(fraSchema),
    defaultValues: {
      customer: "",
      building: "",
      floors: [],
      fra_type: "general_risk_assessment",
      survey_type: "actual_survey",
      due_date: new Date().toISOString().split("T")[0],
      description: "",
      action_required: "",
      rlo_required: false,
      documents: [],
      assets_scope: [],
      status: "draft",
    },
  });

  useEffect(() => {
    if (fra) {
      form.reset({
        customer: fra.customer || "",
        building: fra.building || "",
        floors: fra.floors || [],
        fra_type: fra.fra_type || "general_risk_assessment",
        survey_type: fra.survey_type || "actual_survey",
        due_date: fra.due_date || "",
        description: fra.description || "",
        action_required: fra.action_required || "",
        rlo_required: fra.rlo_required || false,
        documents: fra.documents || [],
        assets_scope: fra.assets_scope || [],
        status: fra.status || "draft",
      });
    }
  }, [fra, form]);

  const validateCurrentStep = async () => {
    const fields = STEPS[currentStep].fields as (keyof FRAFormValues)[];
    return await form.trigger(fields);
  };

  const handleNext = async () => {
    const isValid = await validateCurrentStep();
    if (isValid) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const handleStepClick = async (step: number) => {
    if (step < currentStep) {
      setCurrentStep(step);
    } else if (step > currentStep) {
      const isValid = await validateCurrentStep();
      if (isValid) setCurrentStep(step);
    }
  };

  const onSubmit = async (data: FRAFormValues) => {
    setLoading(true);
    try {
      if (isEditing) {
        await updateFRA(id!, data);
        toast({ title: "FRA updated successfully" });
      } else {
        const result = await createFRA(data);
        toast({ title: "FRA created successfully" });
        navigate(`/fra/${result.id}`);
      }
      queryClient.invalidateQueries({ queryKey: ["fras"] });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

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
      <div className="space-y-6 max-w-4xl mx-auto pb-12">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {isEditing ? "Edit FRA" : "New Fire Risk Assessment"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {isEditing ? `Editing Job ${fra?.job_number}` : "Complete the 3-step process to create a new FRA"}
            </p>
          </div>
        </div>

        <CustomerFormStepper
          steps={STEPS}
          currentStep={currentStep}
          onStepClick={handleStepClick}
        />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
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
                {currentStep === 0 && <FRAScopeStep form={form} />}
                {currentStep === 1 && <FRADetailsStep form={form} />}
                {currentStep === 2 && <FRAAssignmentsStep form={form} />}
              </CardContent>
            </Card>

            <div className="flex justify-between pt-6">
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
                  {isEditing ? "Update FRA" : "Create FRA"}
                </Button>
              ) : (
                <Button type="button" onClick={handleNext}>
                  Next Step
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

export default FRAForm;
