import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { getCustomer, createCustomer, updateCustomer, getAccountReference } from "@/services/customers";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Loader2, Building2, User, CreditCard, FileText } from "lucide-react";
import { CustomerFormStepper } from "@/components/customers/form/CustomerFormStepper";
import { CompanyInfoStep } from "@/components/customers/form/CompanyInfoStep";
import { ContactsStep } from "@/components/customers/form/ContactsStep";
import { BillingStep } from "@/components/customers/form/BillingStep";
import { ContractStep } from "@/components/customers/form/ContractStep";

const customerSchema = z?.object({
  name: z?.string().min(1, "Name is required"),
  account_reference: z?.string()?.optional(),
  contract_status: z?.enum(["active", "pending", "inactive"]),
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
  { label: "Company", description: "Company information", icon: Building2, fields: ["name", "account_reference", "contract_status", "industry_sector", "website", "company_reg_number", "vat_number"] },
  { label: "Contacts", description: "Contact details", icon: User, fields: ["primary_contact_name", "primary_contact_email", "primary_contact_phone", "secondary_contact_name", "secondary_contact_email", "secondary_contact_phone"] },
  { label: "Billing", description: "Billing & finance", icon: CreditCard, fields: ["billing_address", "invoice_email", "payment_terms", "credit_limit", "purchase_order_required"] },
  { label: "Contract", description: "Contract & notes", icon: FileText, fields: ["service_tier", "renewal_type", "contract_start_date", "contract_end_date", "contract_value", "notes"] },
];

const CustomerForm = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const isEditing = !!id;

  const { data: customer, isLoading: customerLoading } = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => {
      return await getCustomer(id!);
    },
    enabled: isEditing,
  });

  const form = useForm<CustomerFormValues>({
    defaultValues: {
      name: "", account_reference: "", contract_status: "pending",
      industry_sector: "", company_reg_number: "", vat_number: "", website: "",
      primary_contact_name: "", primary_contact_email: "", primary_contact_phone: "",
      secondary_contact_name: "", secondary_contact_email: "", secondary_contact_phone: "",
      billing_address: "", invoice_email: "", payment_terms: "",
      purchase_order_required: false, credit_limit: undefined,
      service_tier: "", contract_start_date: "", contract_end_date: "",
      contract_value: undefined, renewal_type: "", notes: "",
    },
  });
  
useEffect(() => {
  const fetchAccountReference = async () => {
    try {
      const accountRefData = await getAccountReference();
      form?.setValue(
        "account_reference",
        accountRefData?.account_reference || ""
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
        name: c?.name || "", account_reference: c?.account_reference || "",
        contract_status: c?.contract_status || "pending",
        industry_sector: c?.industry_sector || "", company_reg_number: c?.company_reg_number || "",
        vat_number: c?.vat_number || "", website: c?.website || "",
        primary_contact_name: c?.primary_contact_name || "",
        primary_contact_email: c?.primary_contact_email || "",
        primary_contact_phone: c?.primary_contact_phone || "",
        secondary_contact_name: c?.secondary_contact_name || "",
        secondary_contact_email: c?.secondary_contact_email || "",
        secondary_contact_phone: c?.secondary_contact_phone || "",
        billing_address: c?.billing_address || "", invoice_email: c?.invoice_email || "",
        payment_terms: c?.payment_terms || "", purchase_order_required: c?.purchase_order_required || false,
        credit_limit: c?.credit_limit || undefined, service_tier: c?.service_tier || "",
        contract_start_date: c?.contract_start_date || "", contract_end_date: c?.contract_end_date || "",
        contract_value: c?.contract_value || undefined, renewal_type: c?.renewal_type || "",
        notes: c?.notes || "",
      });
    }
  }, [customer, form]);

  // Mutation for updating customer data
  const updateMutation = useMutation({
    mutationFn: async (data: CustomerFormValues) => {
      await updateCustomer(id!, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", id] });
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
    const fields = STEPS[currentStep]?.fields as (keyof CustomerFormValues)[];
    const result = await form?.trigger(fields);
    return result;
  };

  const processStep = async () => {
    const isValid = await validateCurrentStep();
    if (!isValid) return false;

    try {
      const data = form?.getValues();

      if (isEditing) {
        await updateMutation.mutateAsync(data);
      } else {
        const newCustomer = await createCustomer(data);

        if (!id) {
          navigate(`/customers/${newCustomer.id}`);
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

  const onSubmit = async (data: CustomerFormValues) => {
    setLoading(true);
    try {
      const payload: any = {
        name: data?.name,
        account_reference: data?.account_reference || null,
        contract_status: data?.contract_status,
        industry_sector: data?.industry_sector || null,
        company_reg_number: data?.company_reg_number || null,
        vat_number: data?.vat_number || null,
        website: data?.website || null,
        primary_contact_name: data?.primary_contact_name || null,
        primary_contact_email: data?.primary_contact_email || null,
        primary_contact_phone: data?.primary_contact_phone || null,
        secondary_contact_name: data?.secondary_contact_name || null,
        secondary_contact_email: data?.secondary_contact_email || null,
        secondary_contact_phone: data?.secondary_contact_phone || null,
        billing_address: data?.billing_address || null,
        invoice_email: data?.invoice_email || null,
        payment_terms: data?.payment_terms || null,
        purchase_order_required: data?.purchase_order_required || false,
        credit_limit: data?.credit_limit || null,
        service_tier: data?.service_tier || null,
        contract_start_date: data?.contract_start_date || null,
        contract_end_date: data?.contract_end_date || null,
        contract_value: data?.contract_value || null,
        renewal_type: data?.renewal_type || null,
        notes: data?.notes || null,
      };

      if (isEditing) {
        await updateCustomer(id!, payload);
        // Invalidate all related queries to ensure fresh data on navigation
        await queryClient.invalidateQueries({ queryKey: ["customer", id] });
        await queryClient.invalidateQueries({ queryKey: ["customers"] });
        toast({ title: "Customer updated successfully" });
        navigate(`/customers/${id}`);
      } else {
        const newCustomer = await createCustomer(payload);
        // Invalidate customer list after creating new customer
        await queryClient.invalidateQueries({ queryKey: ["customers"] });
        toast({ title: "Customer created successfully" });
        navigate(`/customers/${newCustomer?.id}`);
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      const fieldErrors = error?.data;

      if (fieldErrors) {
        form?.clearErrors();

        Object.entries(fieldErrors).forEach(([field, messages]) => {
          form?.setError(field as any, {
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
        <div className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">Loading...</p>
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
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {isEditing ? "Edit Customer" : "New Customer"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {isEditing ? `Editing ${customer?.name}` : "Create a new customer account"}
            </p>
          </div>
        </div>

        {/* Stepper */}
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
                  <StepIcon className="h-4 w-4" /> {step?.label}
                </CardTitle>
                <CardDescription>{step?.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {currentStep === 0 && <CompanyInfoStep form={form} />}
                {currentStep === 1 && <ContactsStep form={form} />}
                {currentStep === 2 && <BillingStep form={form} />}
                {currentStep === 3 && <ContractStep form={form} />}
              </CardContent>
            </Card>

            {/* Navigation */}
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
                  {isEditing ? "Update Customer" : "Create Customer"}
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

export default CustomerForm;
