import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getBuildingSurvey } from "@/services/surveys";
import { api } from "@/lib/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ArrowLeft, FileText, Loader2, Save, Calculator, Plus, Trash2, Image as ImageIcon } from "lucide-react";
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
};

type DefectItem = {
  id: string;
  surveyId: string;
  assetId: string | null;
  assetReference: string | null;
  checklistItem: string;
  rectification: string[];
  sor: SorItem[];
  imageUrl: string | null;
  selected: boolean;
};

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
  const [initialized, setInitialized] = useState(false);

  const { data: buildingSurvey, isLoading: loadingSurvey } = useQuery({
    queryKey: ["building-survey-for-quotation", buildingSurveyId],
    queryFn: async () => {
      const data = await getBuildingSurvey(buildingSurveyId!);
      return data as any;
    },
    enabled: !!buildingSurveyId,
  });

  const { data: surveyDefects, isLoading: loadingDefects } = useQuery({
    queryKey: ["survey-defects-for-quotation", buildingSurveyId],
    queryFn: async () => {
      const preview = await api.get<{ data: { defects: any[] } }>(
        `/api/building-surveys/${buildingSurveyId}/generate-quotation/`,
      );
      return preview.data?.defects || [];
    },
    enabled: !!buildingSurveyId,
  });

  useEffect(() => {
    if (!surveyDefects || initialized) return;

    const items: DefectItem[] = surveyDefects.map((d: any) => ({
      id: crypto.randomUUID(),
      surveyId: String(d.survey_id || d.surveyId || ""),
      assetId: d.asset_id ? String(d.asset_id) : (d.assetId ? String(d.assetId) : null),
      assetReference: d.asset_reference || d.assetReference || null,
      checklistItem: d.checklist_item || d.checklistItem || "Unknown Defect",
      rectification: Array.isArray(d.rectification) ? d.rectification : (d.rectification ? [String(d.rectification)] : []),
      sor: Array.isArray(d.sor) ? d.sor.map((s: any) => ({ ...s, quantity: s.quantity ?? 1 })) : [],
      imageUrl: d.image_url || d.imageUrl || null,
      selected: true,
    }));

    setDefectItems(items);
    setInitialized(true);
  }, [surveyDefects, initialized]);

  const selectedItems = defectItems.filter((item) => item.selected);

  const parseMoney = (value: any) => {
    if (value === null || value === undefined || value === "") return 0;
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : 0;
  };

  const getDefectTotal = (defect: DefectItem) =>
    (defect.sor || []).reduce((sum, s) => {
      const qty = Number.isFinite(Number(s.quantity)) ? Number(s.quantity) : 1;
      return sum + parseMoney(s.price) * qty;
    }, 0);

  const calculations = useMemo(() => {
    const subtotal = selectedItems.reduce((sum, item) => sum + getDefectTotal(item), 0);
    const discountAmount = (subtotal * discountPercentage) / 100;
    const afterDiscount = subtotal - discountAmount;
    const vatAmount = (afterDiscount * vatRate) / 100;
    const total = afterDiscount + vatAmount;
    return { subtotal, discountAmount, vatAmount, total };
  }, [selectedItems, discountPercentage, vatRate]);

  const handleItemSelected = (id: string, selected: boolean) => {
    setDefectItems((items) => items.map((item) => (item.id === id ? { ...item, selected } : item)));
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
              },
            ],
          }
          : item,
      ),
    );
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

  const updateSorField = (defectId: string, index: number, field: keyof SorItem, value: any) => {
    setDefectItems((items) =>
      items.map((item) => {
        if (item.id !== defectId) return item;
        const nextSor = [...(item.sor || [])];
        nextSor[index] = { ...nextSor[index], [field]: value };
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
          sor: (item.sor || []).map((s) => ({ ...s, quantity: s.quantity ?? 1 })),
          image_url: item.imageUrl,
        })),
      };

      const res = await api.post<{ data: any }>(`/api/building-surveys/${buildingSurveyId}/generate-quotation/`, payload);
      return res.data;
    },
    onSuccess: (quotation) => { toast.success("Quotation created successfully"); navigate(`/quotations/${quotation.id}`); },
    onError: (error) => { console.error("Error creating quotation:", error); toast.error("Failed to create quotation"); },
  });

  const formatCurrency = (amount: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);

  if (loadingSurvey || loadingDefects) {
    return <AppLayout><div className="flex items-center justify-center min-h-[400px]"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div></AppLayout>;
  }

  if (!buildingSurvey) {
    return <AppLayout><div className="text-center py-12"><p className="text-muted-foreground">Building survey not found</p><Button variant="link" asChild><Link to="/surveys">Back to Surveys</Link></Button></div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight">Generate Quotation</h1>
            <p className="text-muted-foreground">{buildingSurvey.building_name || ""} • {buildingSurvey.customer_name || ""}</p>
          </div>
          <Button onClick={() => createQuotationMutation.mutate()} disabled={selectedItems.length === 0 || createQuotationMutation.isPending}>
            {createQuotationMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Quotation
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Defects from Survey</CardTitle></CardHeader>
              <CardContent>
                {defectItems.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">No defects found in this survey</p>
                ) : (
                  <div className="space-y-4">
                    {defectItems.map((item, index) => {
                      const defectTotal = getDefectTotal(item);

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "rounded-lg border p-4",
                            item.selected ? "border-destructive/30 bg-destructive/5" : "opacity-60",
                          )}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={item.selected}
                                onCheckedChange={(checked) => handleItemSelected(item.id, checked as boolean)}
                              />
                              <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs font-semibold">
                                {index + 1}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-destructive">
                                  {item.checklistItem}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  {item.assetReference ? (
                                    <Badge variant="secondary" className="rounded-md">
                                      {item.assetReference}
                                    </Badge>
                                  ) : null}
                                  <Badge variant="destructive" className="rounded-md">
                                    ACTUAL DEFECT
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 text-right">
                              <div className="text-sm text-muted-foreground">Total</div>
                              <div className="text-base font-semibold tabular-nums">
                                {formatCurrency(defectTotal)}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3">
                            <Accordion type="multiple" defaultValue={["rectification", "sor"]}>
                              <AccordionItem value="rectification" className="border-b-0">
                                <AccordionTrigger className="py-2 text-xs tracking-wide text-muted-foreground no-underline hover:no-underline">
                                  <span className="flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    RECTIFICATION
                                  </span>
                                </AccordionTrigger>
                                <AccordionContent className="pt-2">
                                  <div className="grid gap-4 md:grid-cols-3">
                                    <div className="md:col-span-2">
                                      {item.rectification?.length ? (
                                        <ul className="list-disc space-y-1 pl-5 text-sm">
                                          {item.rectification.map((r, i) => (
                                            <li key={`${item.id}-rect-${i}`}>{r}</li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <p className="text-sm text-muted-foreground">No rectification notes.</p>
                                      )}
                                    </div>
                                    <div className="md:col-span-1">
                                      {item.imageUrl ? (
                                        <div className="rounded-md border bg-background p-2">
                                          <img
                                            src={item.imageUrl}
                                            alt="Defect photo"
                                            className="h-40 w-full rounded object-cover"
                                            loading="lazy"
                                          />
                                          <div className="mt-1 text-xs text-muted-foreground">Defect photo</div>
                                        </div>
                                      ) : (
                                        <div className="flex h-40 items-center justify-center rounded-md border bg-background text-sm text-muted-foreground">
                                          <span className="flex items-center gap-2">
                                            <ImageIcon className="h-4 w-4" />
                                            No photo
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>

                              <AccordionItem value="sor" className="border-b-0">
                                <AccordionTrigger className="py-2 text-xs tracking-wide text-muted-foreground no-underline hover:no-underline">
                                  <span className="flex items-center gap-2">
                                    <Calculator className="h-4 w-4" />
                                    SOR
                                  </span>
                                </AccordionTrigger>
                                <AccordionContent className="pt-2">
                                  <div className="rounded-md border">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead className="w-28">Code</TableHead>
                                          <TableHead>Description</TableHead>
                                          <TableHead className="w-32">Category</TableHead>
                                          <TableHead className="w-28 text-right">Price</TableHead>
                                          <TableHead className="w-20">Unit</TableHead>
                                          <TableHead className="w-10"></TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {(item.sor || []).length ? (
                                          (item.sor || []).map((s, sorIndex) => (
                                            <TableRow key={`${item.id}-sor-${sorIndex}`}>
                                              <TableCell className="font-mono text-xs">
                                                <Input
                                                  value={s.sor_code || ""}
                                                  onChange={(e) => updateSorField(item.id, sorIndex, "sor_code", e.target.value)}
                                                  className="h-8"
                                                  disabled={!item.selected}
                                                />
                                              </TableCell>
                                              <TableCell>
                                                <Input
                                                  value={(s.short_description || s.description || "") as string}
                                                  onChange={(e) => updateSorField(item.id, sorIndex, "short_description", e.target.value)}
                                                  className="h-8"
                                                  disabled={!item.selected}
                                                />
                                              </TableCell>
                                              <TableCell>
                                                <Input
                                                  value={s.category || ""}
                                                  onChange={(e) => updateSorField(item.id, sorIndex, "category", e.target.value)}
                                                  className="h-8"
                                                  disabled={!item.selected}
                                                />
                                              </TableCell>
                                              <TableCell className="text-right">
                                                <Input
                                                  type="number"
                                                  step="0.01"
                                                  min="0"
                                                  value={parseMoney(s.price)}
                                                  onChange={(e) => updateSorField(item.id, sorIndex, "price", parseMoney(e.target.value))}
                                                  className="h-8 text-right tabular-nums"
                                                  disabled={!item.selected}
                                                />
                                              </TableCell>
                                              <TableCell>
                                                <Input
                                                  value={s.unit || ""}
                                                  onChange={(e) => updateSorField(item.id, sorIndex, "unit", e.target.value)}
                                                  className="h-8"
                                                  disabled={!item.selected}
                                                />
                                              </TableCell>
                                              <TableCell className="text-right">
                                                <Button
                                                  variant="ghost"
                                                  size="icon"
                                                  onClick={() => removeSorRow(item.id, sorIndex)}
                                                  disabled={!item.selected}
                                                >
                                                  <Trash2 className="h-4 w-4" />
                                                </Button>
                                              </TableCell>
                                            </TableRow>
                                          ))
                                        ) : (
                                          <TableRow>
                                            <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                                              No SOR items.
                                            </TableCell>
                                          </TableRow>
                                        )}

                                        <TableRow>
                                          <TableCell colSpan={3} className="font-medium">Total</TableCell>
                                          <TableCell className="text-right font-medium tabular-nums">
                                            {formatCurrency(defectTotal)}
                                          </TableCell>
                                          <TableCell colSpan={2}></TableCell>
                                        </TableRow>
                                      </TableBody>
                                    </Table>
                                  </div>

                                  <div className="mt-3">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => addSorRow(item.id)}
                                      disabled={!item.selected}
                                    >
                                      <Plus className="h-4 w-4 mr-2" />
                                      Add SOR
                                    </Button>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                            </Accordion>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Notes & Terms</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div><Label htmlFor="notes">Additional Notes</Label><Textarea id="notes" placeholder="Any additional notes for the customer..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} /></div>
                <div><Label htmlFor="terms">Terms & Conditions</Label><Textarea id="terms" value={terms} onChange={(e) => setTerms(e.target.value)} rows={6} /></div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Calculator className="h-5 w-5" />Pricing</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div><Label htmlFor="discount">Discount (%)</Label><Input id="discount" type="number" min="0" max="100" step="0.5" value={discountPercentage} onChange={(e) => setDiscountPercentage(parseFloat(e.target.value) || 0)} /></div>
                <div><Label htmlFor="vat">VAT Rate (%)</Label><Input id="vat" type="number" min="0" max="100" step="0.5" value={vatRate} onChange={(e) => setVatRate(parseFloat(e.target.value) || 0)} /></div>
                <div><Label htmlFor="validity">Validity (days)</Label><Input id="validity" type="number" min="1" value={validityDays} onChange={(e) => setValidityDays(parseInt(e.target.value) || 30)} /></div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(calculations.subtotal)}</span></div>
                  {discountPercentage > 0 && (<div className="flex justify-between text-sm"><span className="text-muted-foreground">Discount ({discountPercentage}%)</span><span className="text-destructive">-{formatCurrency(calculations.discountAmount)}</span></div>)}
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">VAT ({vatRate}%)</span><span>{formatCurrency(calculations.vatAmount)}</span></div>
                  <Separator />
                  <div className="flex justify-between font-medium text-lg"><span>Total</span><span>{formatCurrency(calculations.total)}</span></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
