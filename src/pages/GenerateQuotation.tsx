import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  getBuildingSurvey,
  type BuildingSurveyDetail,
} from "@/services/surveys";
import { api, extractResults } from "@/lib/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  FileText,
  Loader2,
  Save,
  Calculator,
  Plus,
  Trash2,
  Image as ImageIcon,
  List,
  Grid,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { format, addDays } from "date-fns";
import { toast } from "sonner";

type SorItem = {
  id?: string | number;
  sor_code?: string | null;
  short_description?: string | null;
  description?: string | null;
  category?: string | null;
  price?: number | string | null;
  unit?: string | null;
  quantity?: number | null;
  isManual?: boolean;
};

type DefectItem = {
  id: string;
  surveyId: string;
  assetId: string | null;
  assetReference: string | null;
  checklistItem: string;
  rectification: string[];
  sor: SorItem[];
  images: string[];
  selected: boolean;
};

type QuotationCustomerDetails = {
  company_logo?: string | null;
  account_reference?: string | null;
  primary_contact_name?: string | null;
  primary_contact_email?: string | null;
  primary_contact_phone?: string | null;
  address?: string | null;
  city?: string | null;
  postcode?: string | null;
};

type QuotationBuildingSurvey = BuildingSurveyDetail & {
  customer_details?: QuotationCustomerDetails | null;
};

type SurveyDefectPreview = {
  survey_id?: string | number | null;
  surveyId?: string | number | null;
  asset_id?: string | number | null;
  assetId?: string | number | null;
  asset_reference?: string | null;
  assetReference?: string | null;
  checklist_item?: string | null;
  checklistItem?: string | null;
  rectification?: string[] | string | null;
  sor?: SorItem[] | null;
  image_url?: string | null;
  imageUrl?: string | null;
};

type QuotationResponse = {
  id: string | number;
};

const parseMoney = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};

const getDefectTotal = (defect: DefectItem) =>
  (defect.sor || []).reduce((sum, s) => {
    const qty = Number.isFinite(Number(s.quantity)) ? Number(s.quantity) : 1;
    return sum + parseMoney(s.price) * qty;
  }, 0);

const DEFAULT_TERMS = `1. This quotation is valid for 30 days from the date of issue.
2. Payment terms: 50% deposit on acceptance, balance on completion.
3. All prices are exclusive of VAT unless otherwise stated.
4. Work will be carried out by qualified fire safety specialists.
5. A certificate of compliance will be issued upon completion.`;

export default function GenerateQuotation() {
  const { buildingSurveyId } = useParams<{ buildingSurveyId: string }>();
  const navigate = useNavigate();

  const [defectItems, setDefectItems] = useState<DefectItem[]>([]);
  const [discountPercentage, setDiscountPercentage] = useState(0);
  const [vatRate, setVatRate] = useState(20);
  const [validityDays, setValidityDays] = useState(30);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState(DEFAULT_TERMS);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [initialized, setInitialized] = useState(false);

  const { data: buildingSurvey, isLoading: loadingSurvey } = useQuery({
    queryKey: ["building-survey-for-quotation", buildingSurveyId],
    queryFn: async () => {
      const data = await getBuildingSurvey(buildingSurveyId!);
      return data as QuotationBuildingSurvey;
    },
    enabled: !!buildingSurveyId,
  });

  const { data: surveyDefects, isLoading: loadingDefects } = useQuery({
    queryKey: ["survey-defects-for-quotation", buildingSurveyId],
    queryFn: async () => {
      const preview = await api.get<{
        data?: { defects?: SurveyDefectPreview[] };
      }>(`/api/building-surveys/${buildingSurveyId}/generate-quotation/`);
      return preview.data?.defects || [];
    },
    enabled: !!buildingSurveyId,
  });

  const { data: sorItems } = useQuery({
    queryKey: ["sor-items"],
    queryFn: async () => {
      const res = await api.get<{
        data?: { results?: SorItem[] } | SorItem[];
        results?: SorItem[];
      }>("/api/sor/", { page_size: 1000 });
      return extractResults<SorItem>(res);
    },
  });

  const { data: sorCategories } = useQuery({
    queryKey: ["sor-categories"],
    queryFn: async () => {
      const res = await api.get("/api/sor/categories/");
      return (res.data || []) as { id: string; name: string }[];
    },
  });

  useEffect(() => {
    if (!surveyDefects || initialized) return;

    const items: DefectItem[] = surveyDefects.map((d) => ({
      id: crypto.randomUUID(),
      surveyId: String(d.survey_id || d.surveyId || ""),
      assetId: d.asset_id
        ? String(d.asset_id)
        : d.assetId
          ? String(d.assetId)
          : null,
      assetReference: d.asset_reference || d.assetReference || null,
      checklistItem: d.checklist_item || d.checklistItem || "Unknown Defect",
      rectification: Array.isArray(d.rectification)
        ? d.rectification
        : d.rectification
          ? [String(d.rectification)]
          : [],
      sor: Array.isArray(d.sor)
        ? d.sor.map((s) => ({
            ...s,
            quantity: s.quantity ?? 1,
            isManual: false,
          }))
        : [],
      images: d.image_url ? [d.image_url] : d.imageUrl ? [d.imageUrl] : [],
      selected: true,
    }));

    setDefectItems(items);
    setInitialized(true);
  }, [surveyDefects, initialized]);

  const selectedItems = defectItems.filter((item) => item.selected);

  const calculations = useMemo(() => {
    const subtotal = selectedItems.reduce(
      (sum, item) => sum + getDefectTotal(item),
      0,
    );
    const discountAmount = (subtotal * discountPercentage) / 100;
    const afterDiscount = subtotal - discountAmount;
    const vatAmount = (afterDiscount * vatRate) / 100;
    const total = afterDiscount + vatAmount;
    return { subtotal, discountAmount, vatAmount, total };
  }, [selectedItems, discountPercentage, vatRate]);

  const handleItemSelected = (id: string, selected: boolean) => {
    setDefectItems((items) =>
      items.map((item) => (item.id === id ? { ...item, selected } : item)),
    );
  };

  const addSorRow = (defectId: string) => {
    setDefectItems((items) =>
      items.map((item) =>
        item.id === defectId
          ? {
              ...item,
              sor: [
                ...(item.sor || []),
                {
                  id: crypto.randomUUID(),
                  sor_code: "",
                  short_description: "",
                  category: "",
                  price: 0,
                  unit: "",
                  quantity: 1,
                  isManual: true,
                },
              ],
            }
          : item,
      ),
    );
  };

  const toggleItemExpansion = (id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const validateQuotation = () => {
    if (selectedItems.length === 0) {
      toast.error("Please select at least one defect");
      return false;
    }

    const hasNoSor = selectedItems.some(
      (item) => !item.sor || item.sor.length === 0,
    );

    if (hasNoSor) {
      toast.error("Each selected defect must contain at least one SOR item");
      return false;
    }

    const hasInvalidAmount = selectedItems.some((item) =>
      item.sor.some(
        (s) =>
          !s.price ||
          Number(s.price) <= 0 ||
          !s.quantity ||
          Number(s.quantity) <= 0,
      ),
    );

    if (hasInvalidAmount) {
      toast.error("SOR items must have valid quantity and amount");
      return false;
    }

    if (calculations.total <= 0) {
      toast.error("Quotation total amount must be greater than 0");
      return false;
    }

    return true;
  };

  const removeSorRow = (defectId: string, index: number) => {
    setDefectItems((items) =>
      items.map((item) =>
        item.id === defectId
          ? { ...item, sor: (item.sor || []).filter((_, i) => i !== index) }
          : item,
      ),
    );
  };

  const updateSorField = <K extends keyof SorItem>(
    defectId: string,
    index: number,
    field: K,
    value: SorItem[K],
  ) => {
    setDefectItems((items) =>
      items.map((item) => {
        if (item.id !== defectId) return item;
        const nextSor = [...(item.sor || [])];
        if (!nextSor[index]?.isManual) return item;
        nextSor[index] = { ...nextSor[index], [field]: value };
        return { ...item, sor: nextSor };
      }),
    );
  };

  const handleSorSelect = (defectId: string, index: number, sor: SorItem) => {
    setDefectItems((items) =>
      items.map((item) => {
        if (item.id !== defectId) return item;
        const nextSor = [...(item.sor || [])];
        if (!nextSor[index]?.isManual) return item;
        nextSor[index] = {
          ...nextSor[index],
          sor_code: sor.sor_code,
          short_description: sor.short_description || sor.description,
          category: sor.category,
          price: sor.price,
          unit: sor.unit,
        };
        return { ...item, sor: nextSor };
      }),
    );
  };

  const createQuotationMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        subtotal: String(calculations.subtotal),
        discount_percentage: String(discountPercentage),
        tax_amount: String(calculations.vatAmount),
        total_amount: String(calculations.total),
        vat_rate: String(vatRate),
        valid_until: format(addDays(new Date(), validityDays), "yyyy-MM-dd"),
        notes: notes || "",
        terms_and_conditions: terms || "",
        items: selectedItems.map((item) => ({
          survey_id: item.surveyId,
          asset_id: item.assetId,
          asset_reference: item.assetReference,
          checklist_item: item.checklistItem,
          rectification: item.rectification || [],
          sor: (item.sor || []).map((s) => ({
            ...s,
            quantity: s.quantity ?? 1,
          })),
          image_url: item.images[0] || null,
        })),
      };

      const res = await api.post<{ data: QuotationResponse }>(
        `/api/building-surveys/${buildingSurveyId}/generate-quotation/`,
        payload,
      );
      return res.data;
    },
    onSuccess: (quotation) => {
      toast.success("Quotation created successfully");
      navigate(`/quotations/${quotation.id}`);
    },
    onError: (error) => {
      console.error("Error creating quotation:", error);
      toast.error("Failed to create quotation");
    },
  });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(amount);

  if (loadingSurvey || loadingDefects) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!buildingSurvey) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Building survey not found</p>
          <Button variant="link" asChild>
            <Link to="/surveys">Back to Surveys</Link>
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 max-w-full overflow-x-hidden">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(-1)}
              className="rounded-full"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Generate Quotation
              </h1>
              <p className="text-sm text-muted-foreground">
                Review and finalize the quotation for the client.
              </p>
            </div>
          </div>
          <Button
            onClick={() => {
              if (!validateQuotation()) return;
              createQuotationMutation.mutate();
            }}
            disabled={
              selectedItems.length === 0 || createQuotationMutation.isPending
            }
            className="w-full md:w-auto"
          >
            {createQuotationMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Quotation
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-9 space-y-6">
            {/* Customer & Site Details Card */}
            <Card className="bg-card border shadow-sm overflow-hidden">
              <CardHeader className="py-3 px-4 sm:px-6 border-b bg-muted/10 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold text-foreground">
                  Customer & Site Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* CLIENT COLUMN */}
                  <div className="flex gap-4">
                    {buildingSurvey.customer_details?.company_logo ? (
                      <div className="shrink-0">
                        <div className="bg-white p-1 rounded-md border shadow-sm flex items-center justify-center w-14 h-14">
                          <img
                            src={buildingSurvey.customer_details.company_logo}
                            alt={buildingSurvey.customer_name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="shrink-0 w-14 h-14 bg-muted rounded-md flex items-center justify-center">
                        <ImageIcon className="h-6 w-6 text-muted-foreground/30" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        Client
                      </div>
                      <div className="font-bold text-sm text-foreground">
                        {buildingSurvey.customer_name || "N/A"}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-medium">
                        REF:{" "}
                        {buildingSurvey.customer_details?.account_reference ||
                          "N/A"}
                      </div>
                    </div>
                  </div>

                  {/* CONTACT COLUMN */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Contact
                    </div>
                    <div className="font-bold text-sm text-foreground">
                      {buildingSurvey.customer_details?.primary_contact_name ||
                        "N/A"}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex flex-col space-y-0.5">
                      <span className="truncate">
                        {buildingSurvey.customer_details?.primary_contact_email}
                      </span>
                      <span>
                        {buildingSurvey.customer_details?.primary_contact_phone}
                      </span>
                    </div>
                  </div>

                  {/* SITE ADDRESS COLUMN */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Site Address
                    </div>
                    <div className="font-bold text-sm text-foreground">
                      {buildingSurvey.building_name || "N/A"}
                    </div>
                    <div className="text-[11px] text-muted-foreground leading-tight">
                      {buildingSurvey.customer_details?.address || "N/A"}
                      <br />
                      {buildingSurvey.customer_details?.city || ""}{" "}
                      {buildingSurvey.customer_details?.postcode || ""}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border">
              <CardHeader className="pb-3 border-b flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                  Defects from Survey
                  <span className="bg-[#ef4444] text-white text-[10px] font-black h-5 w-5 rounded-full flex items-center justify-center">
                    {defectItems.length}
                  </span>
                </CardTitle>
                <div className="flex items-center border rounded-md overflow-hidden w-fit">
                  <button
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "p-1 px-2 border-r transition-colors",
                      viewMode === "list" ? "bg-muted" : "hover:bg-muted/50",
                    )}
                    aria-label="List view"
                    type="button"
                  >
                    <List
                      className={cn(
                        "h-3.5 w-3.5",
                        viewMode === "list" ? "text-primary" : "text-slate-600",
                      )}
                    />
                  </button>
                  <button
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "p-1 px-2 transition-colors",
                      viewMode === "grid" ? "bg-muted" : "hover:bg-muted/50",
                    )}
                    aria-label="Grid view"
                    type="button"
                  >
                    <Grid
                      className={cn(
                        "h-3.5 w-3.5",
                        viewMode === "grid" ? "text-primary" : "text-slate-400",
                      )}
                    />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {defectItems.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    No defects found in this survey
                  </p>
                ) : (
                  <div
                    className={cn(
                      "space-y-4",
                      viewMode === "grid" &&
                        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 space-y-0",
                    )}
                  >
                    {defectItems.map((item, index) => {
                      const defectTotal = getDefectTotal(item);

                      if (viewMode === "grid") {
                        return (
                          <div
                            key={item.id}
                            className={cn(
                              "rounded-lg border bg-card p-4 transition-all shadow-sm flex flex-col justify-between",
                              item.selected
                                ? "border-primary/20 ring-1 ring-primary/5"
                                : "opacity-60",
                            )}
                          >
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <div className="flex items-start gap-2 min-w-0">
                                <Checkbox
                                  checked={item.selected}
                                  onCheckedChange={(checked) =>
                                    handleItemSelected(
                                      item.id,
                                      checked as boolean,
                                    )
                                  }
                                  className="mt-1"
                                />
                                <div className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1e293b] text-white text-[9px] font-bold shrink-0">
                                  {index + 1}
                                </div>
                                <div className="truncate font-bold text-xs text-foreground">
                                  {item.checklistItem}
                                </div>
                              </div>
                              <div className="bg-[#fee2e2] text-[#ef4444] border border-[#fecaca] text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0">
                                High
                              </div>
                            </div>

                            {item.images && item.images.length > 0 && (
                              <div className="mb-3">
                                <img
                                  src={item.images[0]}
                                  alt="Defect"
                                  className="w-full h-24 object-cover rounded border"
                                />
                              </div>
                            )}

                            <div className="flex items-center justify-between mt-auto pt-2 border-t border-dashed">
                              <div className="text-[9px] font-bold uppercase text-muted-foreground">
                                Total
                              </div>
                              <div className="text-xs font-bold tabular-nums">
                                {formatCurrency(defectTotal)}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-[10px] w-full mt-2 gap-1 text-muted-foreground hover:text-foreground"
                              onClick={() => {
                                setViewMode("list");
                                if (!expandedItems.has(item.id))
                                  toggleItemExpansion(item.id);
                              }}
                            >
                              Expand Details
                            </Button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "rounded-lg border bg-card p-5 transition-all shadow-sm",
                            item.selected
                              ? "border-primary/20 ring-1 ring-primary/5"
                              : "opacity-60",
                          )}
                        >
                          <div
                            className="flex flex-col gap-3 cursor-pointer sm:flex-row sm:items-start sm:justify-between"
                            onClick={() => toggleItemExpansion(item.id)}
                          >
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <Checkbox
                                checked={item.selected}
                                onCheckedChange={(checked) =>
                                  handleItemSelected(
                                    item.id,
                                    checked as boolean,
                                  )
                                }
                                onClick={(e) => e.stopPropagation()}
                                className="mt-1"
                              />
                              <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#1e293b] text-white text-[10px] font-bold">
                                {index + 1}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate font-bold text-sm text-foreground">
                                  {item.checklistItem}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  {item.assetReference ? (
                                    <div className="text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                      {item.assetReference}
                                    </div>
                                  ) : null}
                                  <div className="text-[10px] font-bold text-[#ef4444] bg-[#fee2e2] px-1.5 py-0.5 rounded border border-[#fecaca]">
                                    ACTUAL DEFECT
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end sm:gap-8">
                              <div className="text-right">
                                <div className="text-[9px] font-bold uppercase text-muted-foreground mb-0.5">
                                  Severity
                                </div>
                                <div className="bg-[#fee2e2] text-[#ef4444] border border-[#fecaca] text-[10px] font-bold px-3 py-0.5 rounded">
                                  High
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-[9px] font-bold uppercase text-muted-foreground mb-0.5">
                                  Total
                                </div>
                                <div className="text-sm font-bold tabular-nums">
                                  {formatCurrency(defectTotal)}
                                </div>
                              </div>
                              <div className="w-4 flex items-center justify-center">
                                <span
                                  className={cn(
                                    "text-muted-foreground text-[10px] transition-transform duration-200",
                                    expandedItems.has(item.id) && "rotate-180",
                                  )}
                                >
                                  ▼
                                </span>
                              </div>
                            </div>
                          </div>

                          {expandedItems.has(item.id) && (
                            <div className="mt-6 space-y-6 pt-4 border-t border-dashed max-w-full overflow-x-hidden">
                              <div className="grid grid-cols-1 lg:grid-cols-10 gap-8 min-w-0">
                                <div className="lg:col-span-3 space-y-2 min-w-0">
                                  <div className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1.5 mb-2">
                                    <FileText className="h-3 w-3" />
                                    Rectification
                                  </div>
                                  {item.rectification?.length ? (
                                    <ul className="list-disc space-y-2 pl-4 text-[11px] text-foreground font-medium leading-relaxed">
                                      {item.rectification.map((r, i) => (
                                        <li key={`${item.id}-rect-${i}`}>
                                          {r}
                                        </li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="text-[11px] text-muted-foreground">
                                      No rectification notes.
                                    </p>
                                  )}
                                </div>

                                <div className="lg:col-span-7 space-y-3 min-w-0">
                                  <div className="text-[10px] font-bold text-muted-foreground uppercase mb-2 text-left sm:text-right">
                                    Photos
                                  </div>
                                  <div className="flex flex-wrap gap-3 justify-start sm:justify-end">
                                    {(item.images || []).map((img, imgIdx) => (
                                      <div
                                        key={`${item.id}-img-${imgIdx}`}
                                        className="relative group shrink-0"
                                      >
                                        <div className="w-40 h-28 rounded-md overflow-hidden border bg-muted/20">
                                          <img
                                            src={img}
                                            alt={`Defect photo ${imgIdx + 1}`}
                                            className="w-full h-full object-contain"
                                          />
                                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <div className="h-8 w-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                              <Calculator className="h-4 w-4 text-white" />
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="pt-2">
                                {/* Mobile SOR items (stacked) */}
                                <div className="space-y-3 sm:hidden">
                                  {(item.sor || []).length ? (
                                    (item.sor || []).map((s, sorIndex) => {
                                      const rowTotal =
                                        parseMoney(s.price) *
                                        (Number(s.quantity) || 1);
                                      const isRowEditable = Boolean(
                                        item.selected && s.isManual,
                                      );
                                      return (
                                        <div
                                          key={`${item.id}-sor-mobile-${sorIndex}`}
                                          className="rounded-md border bg-background p-3"
                                        >
                                          <div className="flex items-center justify-between gap-3">
                                            <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                              SOR Item {sorIndex + 1}
                                            </div>
                                            <div className="text-xs font-bold tabular-nums">
                                              {formatCurrency(rowTotal)}
                                            </div>
                                          </div>

                                          <div className="mt-3 space-y-2">
                                            <div className="grid grid-cols-1 gap-2">
                                              <Popover>
                                                <PopoverTrigger asChild>
                                                  <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    className="w-full justify-between h-9 text-[11px] px-3 font-normal"
                                                    disabled={!isRowEditable}
                                                    type="button"
                                                  >
                                                    {s.sor_code ||
                                                      "Select Code"}
                                                    <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                                  </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                  className="w-[calc(100vw-2rem)] max-w-[320px] p-0"
                                                  align="start"
                                                >
                                                  <Command>
                                                    <CommandInput placeholder="Search SOR code..." />
                                                    <CommandList>
                                                      <CommandEmpty>
                                                        No SOR found.
                                                      </CommandEmpty>
                                                      <CommandGroup>
                                                        {(sorItems || []).map(
                                                          (sor) => (
                                                            <CommandItem
                                                              key={sor.id}
                                                              onSelect={() => {
                                                                handleSorSelect(
                                                                  item.id,
                                                                  sorIndex,
                                                                  sor,
                                                                );
                                                              }}
                                                              className="text-[11px]"
                                                            >
                                                              <Check
                                                                className={cn(
                                                                  "mr-2 h-3 w-3",
                                                                  s.sor_code ===
                                                                    sor.sor_code
                                                                    ? "opacity-100"
                                                                    : "opacity-0",
                                                                )}
                                                              />
                                                              <div className="flex flex-col">
                                                                <span className="font-bold">
                                                                  {sor.sor_code}
                                                                </span>
                                                                <span className="text-muted-foreground truncate max-w-[calc(100vw-7rem)] sm:max-w-[240px]">
                                                                  {sor.short_description ||
                                                                    sor.description}
                                                                </span>
                                                              </div>
                                                            </CommandItem>
                                                          ),
                                                        )}
                                                      </CommandGroup>
                                                    </CommandList>
                                                  </Command>
                                                </PopoverContent>
                                              </Popover>

                                              <Popover>
                                                <PopoverTrigger asChild>
                                                  <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    className="w-full justify-between h-9 text-[11px] px-3 font-normal"
                                                    disabled={!isRowEditable}
                                                    type="button"
                                                  >
                                                    {sorCategories?.find(
                                                      (c) =>
                                                        c.id === s.category,
                                                    )?.name ||
                                                      s.category ||
                                                      "Select Category"}
                                                    <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                                  </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                  className="w-[calc(100vw-2rem)] max-w-[260px] p-0"
                                                  align="start"
                                                >
                                                  <Command>
                                                    <CommandInput placeholder="Search category..." />
                                                    <CommandList>
                                                      <CommandEmpty>
                                                        No category found.
                                                      </CommandEmpty>
                                                      <CommandGroup>
                                                        {(
                                                          sorCategories || []
                                                        ).map((cat) => (
                                                          <CommandItem
                                                            key={cat.id}
                                                            onSelect={() => {
                                                              updateSorField(
                                                                item.id,
                                                                sorIndex,
                                                                "category",
                                                                cat.id,
                                                              );
                                                            }}
                                                            className="text-[11px]"
                                                          >
                                                            <Check
                                                              className={cn(
                                                                "mr-2 h-3 w-3",
                                                                s.category ===
                                                                  cat.id
                                                                  ? "opacity-100"
                                                                  : "opacity-0",
                                                              )}
                                                            />
                                                            {cat.name}
                                                          </CommandItem>
                                                        ))}
                                                      </CommandGroup>
                                                    </CommandList>
                                                  </Command>
                                                </PopoverContent>
                                              </Popover>
                                            </div>

                                            <Input
                                              value={
                                                (s.short_description ||
                                                  s.description ||
                                                  "") as string
                                              }
                                              onChange={(e) =>
                                                updateSorField(
                                                  item.id,
                                                  sorIndex,
                                                  "short_description",
                                                  e.target.value,
                                                )
                                              }
                                              className="h-9 text-[11px]"
                                              disabled={!isRowEditable}
                                              placeholder="Description"
                                            />

                                            <div className="grid grid-cols-3 gap-2">
                                              <Input
                                                type="number"
                                                min="1"
                                                value={s.quantity ?? 1}
                                                onChange={(e) =>
                                                  updateSorField(
                                                    item.id,
                                                    sorIndex,
                                                    "quantity",
                                                    parseInt(e.target.value) ||
                                                      1,
                                                  )
                                                }
                                                className="h-9 text-[11px] text-center"
                                                disabled={!isRowEditable}
                                                placeholder="Qty"
                                              />
                                              <Input
                                                value={s.unit || ""}
                                                onChange={(e) =>
                                                  updateSorField(
                                                    item.id,
                                                    sorIndex,
                                                    "unit",
                                                    e.target.value,
                                                  )
                                                }
                                                className="h-9 text-[11px] text-center"
                                                disabled={!isRowEditable}
                                                placeholder="Unit"
                                              />
                                              <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={parseMoney(s.price)}
                                                onChange={(e) =>
                                                  updateSorField(
                                                    item.id,
                                                    sorIndex,
                                                    "price",
                                                    parseMoney(e.target.value),
                                                  )
                                                }
                                                className="h-9 text-[11px] text-right tabular-nums"
                                                disabled={!isRowEditable}
                                                placeholder="Price"
                                              />
                                            </div>

                                            {s.isManual && (
                                              <div className="flex justify-end pt-1">
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() =>
                                                    removeSorRow(
                                                      item.id,
                                                      sorIndex,
                                                    )
                                                  }
                                                  className="h-8 px-2 text-[11px] text-destructive hover:text-destructive"
                                                  type="button"
                                                >
                                                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                                                  Remove
                                                </Button>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <div className="text-[11px] text-muted-foreground">
                                      No SOR items yet.
                                    </div>
                                  )}
                                </div>

                                {/* Desktop/Tablet SOR table */}
                                <div className="hidden sm:block rounded-md border max-w-full overflow-x-auto overscroll-x-contain">
                                  <Table className="w-full min-w-[640px] md:min-w-[980px]">
                                    <TableHeader className="bg-muted/30">
                                      <TableRow className="h-8">
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0">
                                          Code
                                        </TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0">
                                          Description
                                        </TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0">
                                          Category
                                        </TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0 w-20 text-center">
                                          Qty
                                        </TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0 w-20">
                                          Unit
                                        </TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0 w-28 text-right">
                                          Unit Price
                                        </TableHead>
                                        <TableHead className="text-[10px] font-bold uppercase h-8 py-0 w-28 text-right">
                                          Total
                                        </TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {(item.sor || []).length
                                        ? (item.sor || []).map(
                                            (s, sorIndex) => {
                                              const rowTotal =
                                                parseMoney(s.price) *
                                                (Number(s.quantity) || 1);
                                              const isRowEditable = Boolean(
                                                item.selected && s.isManual,
                                              );
                                              return (
                                                <TableRow
                                                  key={`${item.id}-sor-${sorIndex}`}
                                                  className="divide-x h-10"
                                                >
                                                  <TableCell className="py-0 p-0">
                                                    <Popover>
                                                      <PopoverTrigger asChild>
                                                        <Button
                                                          variant="ghost"
                                                          role="combobox"
                                                          className="w-full justify-between h-8 text-[11px] px-2 font-normal"
                                                          disabled={
                                                            !isRowEditable
                                                          }
                                                          type="button"
                                                        >
                                                          {s.sor_code ||
                                                            "Select Code"}
                                                          <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                                        </Button>
                                                      </PopoverTrigger>
                                                      <PopoverContent
                                                        className="w-[calc(100vw-2rem)] max-w-[320px] p-0"
                                                        align="start"
                                                      >
                                                        <Command>
                                                          <CommandInput placeholder="Search SOR code..." />
                                                          <CommandList>
                                                            <CommandEmpty>
                                                              No SOR found.
                                                            </CommandEmpty>
                                                            <CommandGroup>
                                                              {(
                                                                sorItems || []
                                                              ).map((sor) => (
                                                                <CommandItem
                                                                  key={sor.id}
                                                                  onSelect={() => {
                                                                    handleSorSelect(
                                                                      item.id,
                                                                      sorIndex,
                                                                      sor,
                                                                    );
                                                                  }}
                                                                  className="text-[11px]"
                                                                >
                                                                  <Check
                                                                    className={cn(
                                                                      "mr-2 h-3 w-3",
                                                                      s.sor_code ===
                                                                        sor.sor_code
                                                                        ? "opacity-100"
                                                                        : "opacity-0",
                                                                    )}
                                                                  />
                                                                  <div className="flex flex-col">
                                                                    <span className="font-bold">
                                                                      {
                                                                        sor.sor_code
                                                                      }
                                                                    </span>
                                                                    <span className="text-muted-foreground truncate max-w-[calc(100vw-7rem)] sm:max-w-[240px]">
                                                                      {sor.short_description ||
                                                                        sor.description}
                                                                    </span>
                                                                  </div>
                                                                </CommandItem>
                                                              ))}
                                                            </CommandGroup>
                                                          </CommandList>
                                                        </Command>
                                                      </PopoverContent>
                                                    </Popover>
                                                  </TableCell>
                                                  <TableCell className="py-0 min-w-[200px]">
                                                    <Input
                                                      value={
                                                        (s.short_description ||
                                                          s.description ||
                                                          "") as string
                                                      }
                                                      onChange={(e) =>
                                                        updateSorField(
                                                          item.id,
                                                          sorIndex,
                                                          "short_description",
                                                          e.target.value,
                                                        )
                                                      }
                                                      className="border-none shadow-none h-8 text-[11px] focus-visible:ring-0 px-1"
                                                      disabled={!isRowEditable}
                                                      placeholder="Description"
                                                    />
                                                  </TableCell>
                                                  <TableCell className="py-0 p-0">
                                                    <Popover>
                                                      <PopoverTrigger asChild>
                                                        <Button
                                                          variant="ghost"
                                                          role="combobox"
                                                          className="w-full justify-between h-8 text-[11px] px-2 font-normal"
                                                          disabled={
                                                            !isRowEditable
                                                          }
                                                          type="button"
                                                        >
                                                          {sorCategories?.find(
                                                            (c) =>
                                                              c.id ===
                                                              s.category,
                                                          )?.name ||
                                                            s.category ||
                                                            "Select Category"}
                                                          <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                                                        </Button>
                                                      </PopoverTrigger>
                                                      <PopoverContent
                                                        className="w-[calc(100vw-2rem)] max-w-[260px] p-0"
                                                        align="start"
                                                      >
                                                        <Command>
                                                          <CommandInput placeholder="Search category..." />
                                                          <CommandList>
                                                            <CommandEmpty>
                                                              No category found.
                                                            </CommandEmpty>
                                                            <CommandGroup>
                                                              {(
                                                                sorCategories ||
                                                                []
                                                              ).map((cat) => (
                                                                <CommandItem
                                                                  key={cat.id}
                                                                  onSelect={() => {
                                                                    updateSorField(
                                                                      item.id,
                                                                      sorIndex,
                                                                      "category",
                                                                      cat.id,
                                                                    );
                                                                  }}
                                                                  className="text-[11px]"
                                                                >
                                                                  <Check
                                                                    className={cn(
                                                                      "mr-2 h-3 w-3",
                                                                      s.category ===
                                                                        cat.id
                                                                        ? "opacity-100"
                                                                        : "opacity-0",
                                                                    )}
                                                                  />
                                                                  {cat.name}
                                                                </CommandItem>
                                                              ))}
                                                            </CommandGroup>
                                                          </CommandList>
                                                        </Command>
                                                      </PopoverContent>
                                                    </Popover>
                                                  </TableCell>
                                                  <TableCell className="py-0">
                                                    <Input
                                                      type="number"
                                                      min="1"
                                                      value={s.quantity ?? 1}
                                                      onChange={(e) =>
                                                        updateSorField(
                                                          item.id,
                                                          sorIndex,
                                                          "quantity",
                                                          parseInt(
                                                            e.target.value,
                                                          ) || 1,
                                                        )
                                                      }
                                                      className="border border-muted/50 h-7 text-[11px] focus-visible:ring-primary/20 text-center w-14 mx-auto"
                                                      disabled={!isRowEditable}
                                                    />
                                                  </TableCell>
                                                  <TableCell className="py-0">
                                                    <Input
                                                      value={s.unit || ""}
                                                      onChange={(e) =>
                                                        updateSorField(
                                                          item.id,
                                                          sorIndex,
                                                          "unit",
                                                          e.target.value,
                                                        )
                                                      }
                                                      className="border border-muted/50 h-7 text-[11px] focus-visible:ring-primary/20 text-center w-14"
                                                      disabled={!isRowEditable}
                                                      placeholder="unit"
                                                    />
                                                  </TableCell>
                                                  <TableCell className="py-0 text-right">
                                                    <Input
                                                      type="number"
                                                      step="0.01"
                                                      min="0"
                                                      value={parseMoney(
                                                        s.price,
                                                      )}
                                                      onChange={(e) =>
                                                        updateSorField(
                                                          item.id,
                                                          sorIndex,
                                                          "price",
                                                          parseMoney(
                                                            e.target.value,
                                                          ),
                                                        )
                                                      }
                                                      className="border-none shadow-none h-8 text-[11px] text-right tabular-nums focus-visible:ring-0 px-1"
                                                      disabled={!isRowEditable}
                                                    />
                                                  </TableCell>
                                                  <TableCell className="py-0 text-right pr-4 relative">
                                                    <div className="flex items-center justify-end gap-2">
                                                      <span className="text-[11px] font-bold tabular-nums">
                                                        {formatCurrency(
                                                          rowTotal,
                                                        )}
                                                      </span>
                                                      {s.isManual && (
                                                        <button
                                                          onClick={() =>
                                                            removeSorRow(
                                                              item.id,
                                                              sorIndex,
                                                            )
                                                          }
                                                          className="text-destructive hover:text-destructive/80 transition-colors p-1"
                                                          title="Remove added item"
                                                          type="button"
                                                        >
                                                          <Trash2 className="h-3 w-3" />
                                                        </button>
                                                      )}
                                                    </div>
                                                  </TableCell>
                                                </TableRow>
                                              );
                                            },
                                          )
                                        : null}
                                    </TableBody>
                                  </Table>
                                </div>

                                <div className="mt-4 flex justify-between items-center px-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => addSorRow(item.id)}
                                    className="h-8 text-[10px] font-bold uppercase gap-2 border-muted-foreground/20 hover:bg-muted"
                                    disabled={!item.selected}
                                  >
                                    <Plus className="h-3 w-3" />
                                    Add SOR Item
                                  </Button>
                                  <div className="text-right">
                                    <span className="text-[10px] font-bold uppercase text-muted-foreground mr-4">
                                      Items Total
                                    </span>
                                    <span className="text-xs font-bold tabular-nums">
                                      {formatCurrency(defectTotal)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
            {/* Additional Notes & Terms (Inside Left Column) */}
            <Card className="shadow-sm border bg-muted/10">
              <CardHeader className="py-3 px-4 sm:px-6 border-b bg-card rounded-t-lg">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  Additional Notes & Terms
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label
                      htmlFor="notes"
                      className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Client Notes
                    </Label>
                    <Textarea
                      id="notes"
                      placeholder="Add any additional notes or specific recommendations for the customer..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={5}
                      className="bg-background resize-none text-[11px] focus-visible:ring-primary/20 border-muted p-4"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label
                        htmlFor="terms"
                        className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                      >
                        Terms & Conditions
                      </Label>
                    </div>
                    <div className="bg-background border rounded-md p-4 min-h-[120px] text-[11px] leading-relaxed relative">
                      <Textarea
                        id="terms"
                        value={terms}
                        onChange={(e) => setTerms(e.target.value)}
                        className="bg-transparent border-none resize-none text-[11px] h-full overflow-hidden p-0 focus-visible:ring-0"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quote Summary Card (Right Column - Sticky) */}
          <div className="lg:col-span-3 lg:sticky lg:top-6 space-y-6">
            <Card className="shadow-sm border overflow-hidden">
              <CardHeader className="py-3 px-4 sm:px-6 border-b bg-muted/10">
                <CardTitle className="text-sm font-bold text-foreground">
                  Quote Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-6">
                {/* Editable Inputs matching Image 2 */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="discount"
                        className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                      >
                        Discount (%)
                      </Label>
                      <Input
                        id="discount"
                        type="number"
                        value={discountPercentage}
                        onChange={(e) =>
                          setDiscountPercentage(parseFloat(e.target.value) || 0)
                        }
                        className="h-10 text-sm font-medium bg-background"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="vat"
                        className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                      >
                        VAT Rate (%)
                      </Label>
                      <Input
                        id="vat"
                        type="number"
                        value={vatRate}
                        onChange={(e) =>
                          setVatRate(parseFloat(e.target.value) || 0)
                        }
                        className="h-10 text-sm font-medium bg-background"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="validity"
                      className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Valid For (Days)
                    </Label>
                    <Input
                      id="validity"
                      type="number"
                      value={validityDays}
                      onChange={(e) =>
                        setValidityDays(parseInt(e.target.value) || 30)
                      }
                      className="h-10 text-sm font-medium bg-background"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-dashed">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-muted-foreground font-medium">
                      Subtotal
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(calculations.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-muted-foreground font-medium">
                      Discount
                    </span>
                    <span className="text-destructive font-bold tabular-nums">
                      - {formatCurrency(calculations.discountAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-muted-foreground font-medium">
                      VAT ({vatRate}%)
                    </span>
                    <span className="font-bold tabular-nums">
                      + {formatCurrency(calculations.vatAmount)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-dashed">
                  <div className="flex justify-between items-end">
                    <div className="text-[11px] font-bold text-foreground">
                      Total Due
                    </div>
                    <div className="text-2xl font-black text-[#10b981] tabular-nums leading-none">
                      {formatCurrency(calculations.total)}
                    </div>
                  </div>
                </div>

                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-md p-3 flex justify-between items-center">
                  <span className="text-[10px] font-medium text-slate-600">
                    Profit Margin (Approx.)
                  </span>
                  <span className="text-[11px] font-bold text-[#10b981]">
                    25%
                  </span>
                </div>

                <div className="space-y-2">
                  <Button
                    onClick={() => {
                      if (!validateQuotation()) return;
                      createQuotationMutation.mutate();
                    }}
                    className="w-full bg-[#1e293b] hover:bg-[#0f172a] text-white font-bold h-10 text-xs shadow-sm"
                  >
                    Save Quote
                  </Button>
                </div>

                {/* Validity Info Box */}
                <div className="bg-[#eff6ff] border border-[#bfdbfe] rounded-md p-3 flex items-start gap-3">
                  <div className="shrink-0 mt-0.5">
                    <div className="w-4 h-4 rounded-full border border-blue-600 text-blue-600 flex items-center justify-center font-bold text-[10px]">
                      i
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-medium text-blue-900">
                      This quotation is valid for {validityDays} days
                    </div>
                    <div className="text-[9px] text-blue-700 font-medium">
                      Valid until:{" "}
                      {format(addDays(new Date(), validityDays), "dd MMM yyyy")}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
