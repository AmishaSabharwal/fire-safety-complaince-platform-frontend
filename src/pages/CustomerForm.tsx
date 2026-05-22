import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  getCustomer,
  createCustomer,
  updateCustomer,
  getAccountReference,
} from "@/services/customers";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Building2,
  User,
  CreditCard,
  FileText,
  Check,
} from "lucide-react";
import { CompanyInfoStep } from "@/components/customers/form/CompanyInfoStep";
import { ContactsStep } from "@/components/customers/form/ContactsStep";
import { BillingStep } from "@/components/customers/form/BillingStep";
import { ContractStep } from "@/components/customers/form/ContractStep";

const customerSchema = z?.object({
  name: z?.string().min(1, "Name is required"),
  account_reference: z?.string()?.optional(),
  contract_status: z?.enum(["active", "pending", "inactive"]),
  company_logo: z.any().optional(),
  industry_sector: z?.string()?.optional(),
  company_reg_number: z?.string()?.optional(),
  vat_number: z?.string()?.optional(),
  website: z?.string()?.optional(),
  primary_contact_name: z?.string()?.optional(),
  primary_contact_email: z?.string().email()?.optional().or(z?.literal("")),
  primary_contact_phone: z?.string()?.optional(),
  secondary_contact_name: z?.string()?.optional(),
  secondary_contact_email: z?.string().email()?.optional().or(z?.literal("")),
  secondary_contact_phone: z?.string()?.optional(),
  billing_address: z?.string()?.optional(),
  invoice_email: z?.string().email()?.optional().or(z?.literal("")),
  payment_terms: z?.string()?.optional(),
  purchase_order_required: z?.boolean()?.optional(),
  credit_limit: z?.coerce.number()?.optional(),
  service_tier: z?.string()?.optional(),
  contract_start_date: z?.string()?.optional(),
  contract_end_date: z?.string()?.optional(),
  contract_value: z?.coerce.number()?.optional(),
  renewal_type: z?.string()?.optional(),
  notes: z?.string()?.optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

const STEPS = [
  {
    label: "Company",
    description: "Basic company details",
    icon: Building2,
    fields: [
      "name",
      "account_reference",
      "contract_status",
      "industry_sector",
      "website",
      "company_reg_number",
      "vat_number",
    ],
  },
  {
    label: "Contacts",
    description: "Primary & secondary contacts",
    icon: User,
    fields: [
      "primary_contact_name",
      "primary_contact_email",
      "primary_contact_phone",
      "secondary_contact_name",
      "secondary_contact_email",
      "secondary_contact_phone",
    ],
  },
  {
    label: "Billing",
    description: "Billing & finance info",
    icon: CreditCard,
    fields: [
      "billing_address",
      "invoice_email",
      "payment_terms",
      "credit_limit",
      "purchase_order_required",
    ],
  },
  {
    label: "Contract",
    description: "Contract terms & notes",
    icon: FileText,
    fields: [
      "service_tier",
      "renewal_type",
      "contract_start_date",
      "contract_end_date",
      "contract_value",
      "notes",
    ],
  },
];

function buildFormData(data: CustomerFormValues): FormData {
  const formData = new FormData();
  const payload: Record<string, any> = {
    name: data.name,
    account_reference: data.account_reference || "",
    contract_status: data.contract_status,
    industry_sector: data.industry_sector || "",
    company_reg_number: data.company_reg_number || "",
    vat_number: data.vat_number || "",
    website: data.website || "",
    primary_contact_name: data.primary_contact_name || "",
    primary_contact_email: data.primary_contact_email || "",
    primary_contact_phone: data.primary_contact_phone || "",
    secondary_contact_name: data.secondary_contact_name || "",
    secondary_contact_email: data.secondary_contact_email || "",
    secondary_contact_phone: data.secondary_contact_phone || "",
    billing_address: data.billing_address || "",
    invoice_email: data.invoice_email || "",
    payment_terms: data.payment_terms || "",
    purchase_order_required: data.purchase_order_required ? "true" : "false",
    credit_limit: data.credit_limit ? String(data.credit_limit) : "",
    service_tier: data.service_tier || "",
    contract_start_date: data.contract_start_date || "",
    contract_end_date: data.contract_end_date || "",
    contract_value: data.contract_value ? String(data.contract_value) : "",
    renewal_type: data.renewal_type || "",
    notes: data.notes || "",
  };
  Object.entries(payload).forEach(([key, value]) =>
    formData.append(key, value),
  );
  if (data.company_logo instanceof File)
    formData.append("company_logo", data.company_logo);
  return formData;
}

const CustomerForm = () => {
  const { id } = useParams<{ id: string }>();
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
  const isEditing = !!id;

  const { data: customer, isLoading: customerLoading } = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => await getCustomer(id!),
    enabled: isEditing,
  });

  const form = useForm<CustomerFormValues>({
    defaultValues: {
      name: "",
      account_reference: "",
      contract_status: "pending",
      industry_sector: "",
      company_reg_number: "",
      vat_number: "",
      website: "",
      primary_contact_name: "",
      primary_contact_email: "",
      primary_contact_phone: "",
      secondary_contact_name: "",
      secondary_contact_email: "",
      secondary_contact_phone: "",
      billing_address: "",
      invoice_email: "",
      payment_terms: "",
      purchase_order_required: false,
      credit_limit: undefined,
      service_tier: "",
      contract_start_date: "",
      contract_end_date: "",
      contract_value: undefined,
      renewal_type: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (isEditing) return;
    const fetchAccountReference = async () => {
      try {
        const accountRefData = await getAccountReference();
        form?.setValue(
          "account_reference",
          accountRefData?.account_reference || "",
        );
      } catch (err) {
        console.error("Failed to fetch account reference:", err);
      }
    };
    fetchAccountReference();
  }, [form]);

  useEffect(() => {
    if (customer) {
      const c = customer as any;
      form?.reset({
        name: c?.name || "",
        account_reference: c?.account_reference || "",
        contract_status: c?.contract_status || "pending",
        industry_sector: c?.industry_sector || "",
        company_reg_number: c?.company_reg_number || "",
        vat_number: c?.vat_number || "",
        website: c?.website || "",
        primary_contact_name: c?.primary_contact_name || "",
        primary_contact_email: c?.primary_contact_email || "",
        primary_contact_phone: c?.primary_contact_phone || "",
        secondary_contact_name: c?.secondary_contact_name || "",
        secondary_contact_email: c?.secondary_contact_email || "",
        secondary_contact_phone: c?.secondary_contact_phone || "",
        billing_address: c?.billing_address || "",
        invoice_email: c?.invoice_email || "",
        payment_terms: c?.payment_terms || "",
        purchase_order_required: c?.purchase_order_required || false,
        credit_limit: c?.credit_limit || undefined,
        service_tier: c?.service_tier || "",
        contract_start_date: c?.contract_start_date || "",
        contract_end_date: c?.contract_end_date || "",
        contract_value: c?.contract_value || undefined,
        renewal_type: c?.renewal_type || "",
        notes: c?.notes || "",
      });
    }
  }, [customer, form]);

  const validateCurrentStep = async () => {
    const fields = STEPS[currentStep]?.fields as (keyof CustomerFormValues)[];
    return await form?.trigger(fields);
  };

  const processStep = async () => {
    const isValid = await validateCurrentStep();
    if (!isValid) return false;
    try {
      const data = form?.getValues();
      const payload = buildFormData(data);
      if (isEditing) {
        await updateCustomer(id!, payload);
        queryClient.invalidateQueries({ queryKey: ["customer", id] });
      } else {
        const newCustomer = await createCustomer(payload);
        if (!id) navigate(`/customers/${newCustomer.id}`);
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
        if (currentStepFields?.some((f) => errorFields?.includes(f)))
          return false;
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

  const onSubmit = async (data: CustomerFormValues) => {
    setLoading(true);
    try {
      const payload = buildFormData(data);
      if (isEditing) {
        await updateCustomer(id!, payload);
        await queryClient.invalidateQueries({ queryKey: ["customer", id] });
        await queryClient.invalidateQueries({ queryKey: ["customers"] });
        toast({ title: "Customer updated successfully" });
        navigate(`/customers/${id}`);
      } else {
        const newCustomer = await createCustomer(payload);
        await queryClient.invalidateQueries({ queryKey: ["customers"] });
        toast({ title: "Customer created successfully" });
        navigate(`/customers/${newCustomer?.id}`);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      const fieldErrors = error?.data;
      if (fieldErrors) {
        form.clearErrors();
        Object.entries(fieldErrors).forEach(([field, messages]) => {
          form.setError(field as any, {
            type: "server",
            message: (messages as string[])[0],
          });
        });
      }
    } finally {
      setLoading(false);
    }
  };

  if (isEditing && customerLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-6 w-6 rounded-full border-2 border-zinc-300 border-t-zinc-800 animate-spin" />
            <p className="text-sm text-zinc-400">Loading customer…</p>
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
                {isEditing ? `Edit Customer` : "New Customer"}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isEditing
                  ? `Editing ${customer?.name}`
                  : "Create a new customer account"}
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
                      {currentStep === 0 && <CompanyInfoStep form={form} />}
                      {currentStep === 1 && <ContactsStep form={form} />}
                      {currentStep === 2 && <BillingStep form={form} />}
                      {currentStep === 3 && <ContractStep form={form} />}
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
                      {isEditing ? "Update Customer" : "Create Customer"}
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

export default CustomerForm;
