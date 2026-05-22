import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCompanyProfile,
  updateCompanyProfile,
  type CompanyProfile as CompanyProfileType,
} from "@/services/settings";
import { COMPLIANCE_PROFILES } from "@/lib/complianceProfiles";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface CompanyProfile {
  id: string;
  company_name: string | null;
  country_code: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_url: string | null;
  company_reg_number: string | null;
  vat_number: string | null;
  primary_color: string | null;
  secondary_color: string | null;
}

export function CompanyProfileManager() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Partial<CompanyProfile>>({});
  const [hasChanges, setHasChanges] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["company-profile"],
    queryFn: async () => {
      try {
        const data = await getCompanyProfile();
        return data as unknown as CompanyProfile | null;
      } catch {
        return null;
      }
    },
  });

  useEffect(() => {
    if (profile) {
      setForm(profile);
      setHasChanges(false);
    }
  }, [profile]);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      await updateCompanyProfile({
        company_name: form.company_name || null,
        address: form.address || null,
        phone: form.phone || null,
        email: form.email || null,
        website: form.website || null,
        registration_number: form.company_reg_number || null,
        vat_number: form.vat_number || null,
      } as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company-profile"] });
      queryClient.invalidateQueries({ queryKey: ["organisation-compliance"] });
      setHasChanges(false);
      toast.success("Company profile saved");
    },
    onError: (error) => {
      toast.error("Failed to save: " + error.message);
    },
  });

  const activeComplianceProfile = form.country_code
    ? COMPLIANCE_PROFILES.find((p) => p.country_code === form.country_code)
    : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Company Profile</CardTitle>
          <CardDescription>
            Your company details for quotations and reports. The country
            selection drives which compliance standards apply.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company_name">Company Name</Label>
              <Input
                id="company_name"
                value={form.company_name || ""}
                onChange={(e) => updateField("company_name", e.target.value)}
                placeholder="SM Fire Ltd"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Select
                value={form.country_code || ""}
                onValueChange={(val) => updateField("country_code", val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {COMPLIANCE_PROFILES.map((p) => (
                    <SelectItem key={p.country_code} value={p.country_code}>
                      {p.flag} {p.country_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={form.address || ""}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="123 Fire Safety Road, London"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={form.phone || ""}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+44 20 1234 5678"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email || ""}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="info@company.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={form.website || ""}
                onChange={(e) => updateField("website", e.target.value)}
                placeholder="https://company.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reg">Company Reg Number</Label>
              <Input
                id="reg"
                value={form.company_reg_number || ""}
                onChange={(e) =>
                  updateField("company_reg_number", e.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vat">VAT Number</Label>
              <Input
                id="vat"
                value={form.vat_number || ""}
                onChange={(e) => updateField("vat_number", e.target.value)}
              />
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="text-sm font-medium mb-3">Report Branding</h3>
            <p className="text-xs text-muted-foreground mb-4">
              These colors will be used in survey reports and exported
              documents.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={form.primary_color || "#1e3a5f"}
                    onChange={(e) =>
                      updateField("primary_color", e.target.value)
                    }
                    className="h-10 w-10 rounded cursor-pointer border"
                  />
                  <Input
                    value={form.primary_color || ""}
                    onChange={(e) =>
                      updateField("primary_color", e.target.value)
                    }
                    placeholder="#1e3a5f"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Secondary Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={form.secondary_color || "#e94560"}
                    onChange={(e) =>
                      updateField("secondary_color", e.target.value)
                    }
                    className="h-10 w-10 rounded cursor-pointer border"
                  />
                  <Input
                    value={form.secondary_color || ""}
                    onChange={(e) =>
                      updateField("secondary_color", e.target.value)
                    }
                    placeholder="#e94560"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={!hasChanges || saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      {activeComplianceProfile && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm">
                Active Compliance: {activeComplianceProfile.flag}{" "}
                {activeComplianceProfile.country_name}
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Saving will automatically enable the compliance standards below
              and disable all others.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {activeComplianceProfile.standards.map((s) => (
                <Badge key={s.code} variant="secondary" className="text-xs">
                  {s.code}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
