import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getBuildingSurvey, generateQuotationFromSurvey } from "@/services/surveys";
import { listDefectLibrary } from "@/services/settings";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ArrowLeft, FileText, Loader2, Save, Calculator } from "lucide-react";
import { format, addDays } from "date-fns";
import { toast } from "sonner";

type DefectItem = {
  id: string;
  surveyDefectId: string;
  assetId: string;
  assetReference: string;
  defectName: string;
  component: string;
  severity: string;
  estimatedCostMin: number | null;
  estimatedCostMax: number | null;
  notes: string | null;
  selected: boolean;
  unitPrice: number;
  quantity: number;
};

const severityColors: Record<string, string> = {
  critical: "bg-destructive/20 text-destructive",
  major: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  minor: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

const DEFAULT_TERMS = `1. This quotation is valid for 30 days from the date of issue.
2. Payment terms: 50% deposit on acceptance, balance on completion.
3. All prices are exclusive of VAT unless otherwise stated.
4. Work will be carried out by qualified fire safety specialists.
5. A certificate of compliance will be issued upon completion.`;

export default function GenerateQuotation() {
  const { buildingSurveyId } = useParams<{ buildingSurveyId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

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
      // Fetch survey defects via the building survey report endpoint
      const reportData = await api.get<{ data: any }>(`/api/building-surveys/${buildingSurveyId}/defects/`);
      const defects = reportData.data || [];
      return defects.map((d: any) => ({
        ...d,
        assetId: d.asset_id || d.assetId,
        assetReference: d.asset_reference || d.assetReference || "Unknown",
        defect: d.defect || {
          defect_name: d.defect_name,
          component: d.component,
          severity: d.severity,
          estimated_cost_min: d.estimated_cost_min,
          estimated_cost_max: d.estimated_cost_max,
          remediation_action: d.remediation_action,
        },
      }));
    },
    enabled: !!buildingSurveyId,
  });

  useMemo(() => {
    if (surveyDefects && !initialized) {
      const items: DefectItem[] = surveyDefects.map((d) => ({
        id: crypto.randomUUID(),
        surveyDefectId: d.id,
        assetId: d.assetId || "",
        assetReference: d.assetReference,
        defectName: d.defect?.defect_name || "Unknown Defect",
        component: d.defect?.component || "Unknown",
        severity: d.defect?.severity || "minor",
        estimatedCostMin: d.defect?.estimated_cost_min,
        estimatedCostMax: d.defect?.estimated_cost_max,
        notes: d.notes,
        selected: true,
        unitPrice:
          d.defect?.estimated_cost_min && d.defect?.estimated_cost_max
            ? (d.defect.estimated_cost_min + d.defect.estimated_cost_max) / 2
            : d.defect?.estimated_cost_min || d.defect?.estimated_cost_max || 0,
        quantity: 1,
      }));
      setDefectItems(items);
      setInitialized(true);
    }
  }, [surveyDefects, initialized]);

  const selectedItems = defectItems.filter((item) => item.selected);

  const calculations = useMemo(() => {
    const subtotal = selectedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const discountAmount = (subtotal * discountPercentage) / 100;
    const afterDiscount = subtotal - discountAmount;
    const vatAmount = (afterDiscount * vatRate) / 100;
    const total = afterDiscount + vatAmount;
    return { subtotal, discountAmount, vatAmount, total };
  }, [selectedItems, discountPercentage, vatRate]);

  const handleItemChange = (id: string, field: "selected" | "unitPrice" | "quantity", value: boolean | number) => {
    setDefectItems((items) => items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const createQuotationMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("Missing required data");

      const payload = {
        building_survey: buildingSurveyId,
        status: "draft",
        subtotal: String(calculations.subtotal),
        discount_percentage: String(discountPercentage),
        tax_amount: String(calculations.vatAmount),
        total_amount: String(calculations.total),
        valid_until: format(addDays(new Date(), validityDays), "yyyy-MM-dd"),
        notes: notes || null,
        items: selectedItems.map((item) => ({
          asset: item.assetId,
          description: item.defectName,
          quantity: item.quantity,
          unit_cost: String(item.unitPrice),
          total_cost: String(item.unitPrice * item.quantity),
          defect_reference: item.surveyDefectId || null,
        })),
      };

      const res = await api.post<{ data: any }>('/api/quotations/', payload);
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
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12"></TableHead>
                          <TableHead>Asset</TableHead>
                          <TableHead>Defect</TableHead>
                          <TableHead>Component</TableHead>
                          <TableHead>Severity</TableHead>
                          <TableHead className="text-right">Unit Price</TableHead>
                          <TableHead className="w-20 text-center">Qty</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {defectItems.map((item) => (
                          <TableRow key={item.id} className={!item.selected ? "opacity-50" : ""}>
                            <TableCell><Checkbox checked={item.selected} onCheckedChange={(checked) => handleItemChange(item.id, "selected", checked as boolean)} /></TableCell>
                            <TableCell className="font-medium">{item.assetReference}</TableCell>
                            <TableCell>{item.defectName}</TableCell>
                            <TableCell>{item.component}</TableCell>
                            <TableCell><Badge className={severityColors[item.severity]}>{item.severity.charAt(0).toUpperCase() + item.severity.slice(1)}</Badge></TableCell>
                            <TableCell className="text-right">
                              <Input type="number" step="0.01" min="0" value={item.unitPrice} onChange={(e) => handleItemChange(item.id, "unitPrice", parseFloat(e.target.value) || 0)} className="w-24 text-right" disabled={!item.selected} />
                            </TableCell>
                            <TableCell>
                              <Input type="number" min="1" value={item.quantity} onChange={(e) => handleItemChange(item.id, "quantity", parseInt(e.target.value) || 1)} className="w-16 text-center" disabled={!item.selected} />
                            </TableCell>
                            <TableCell className="text-right font-medium">{formatCurrency(item.unitPrice * item.quantity)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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
