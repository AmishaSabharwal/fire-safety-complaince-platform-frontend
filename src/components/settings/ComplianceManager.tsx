import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCompanyProfile } from "@/services/settings";
import {
  listComplianceProfiles,
  listOrganisationCompliance,
  createComplianceProfile as createComplianceProfileApi,
  createOrganisationCompliance,
  updateOrganisationCompliance,
} from "@/services/compliance";
import { COMPLIANCE_PROFILES, type ComplianceProfile } from "@/lib/complianceProfiles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, Globe, AlertTriangle, ChevronRight, Ruler, Clock, ShieldCheck, FileText } from "lucide-react";
import { toast } from "sonner";
import { ChecklistManager } from "./ChecklistManager";
import { DefectLibraryManager } from "./DefectLibraryManager";

export function ComplianceManager() {
  const queryClient = useQueryClient();
  const [seeding, setSeeding] = useState(false);
  const [detailProfile, setDetailProfile] = useState<ComplianceProfile | null>(null);

  const { data: companyProfile } = useQuery({
    queryKey: ["company-profile"],
    queryFn: async () => {
      try {
        const data = await getCompanyProfile();
        return data as any;
      } catch {
        return null;
      }
    },
  });

  const companyCountry = companyProfile?.country_code;

  const { data: dbProfiles, isLoading: loadingProfiles } = useQuery({
    queryKey: ["compliance-profiles"],
    queryFn: async () => {
      const data = await listComplianceProfiles();
      return data as any[];
    },
  });

  const { data: orgCompliance, isLoading: loadingOrg } = useQuery({
    queryKey: ["organisation-compliance"],
    queryFn: async () => {
      const data = await listOrganisationCompliance();
      return data as any[];
    },
  });

  const seedProfiles = async () => {
    setSeeding(true);
    try {
      for (const profile of COMPLIANCE_PROFILES) {
        const exists = dbProfiles?.find(
          (p: any) => p.country_code === profile.country_code
        );
        if (!exists) {
          await createComplianceProfileApi({
            name: profile.country_name,
            country: profile.country_code,
            description: profile.country_name + " compliance standards",
          } as any);
        }
      }
      queryClient.invalidateQueries({ queryKey: ["compliance-profiles"] });
      toast.success("Compliance profiles synced");
    } catch (error: any) {
      toast.error("Failed to sync profiles: " + error.message);
    } finally {
      setSeeding(false);
    }
  };

  const toggleMutation = useMutation({
    mutationFn: async ({
      profileId,
      enabled,
    }: {
      profileId: string;
      enabled: boolean;
    }) => {
      const existing = orgCompliance?.find(
        (oc: any) => oc.compliance_profile_id === profileId || oc.compliance_profile === profileId
      );
      if (existing) {
        await updateOrganisationCompliance((existing as any).id, { is_active: enabled } as any);
      } else {
        await createOrganisationCompliance({ compliance_profile: profileId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organisation-compliance"] });
      toast.success("Compliance profile updated");
    },
    onError: (error: any) => {
      toast.error("Failed to update: " + error.message);
    },
  });

  const isProfileEnabled = (countryCode: string): boolean => {
    const dbProfile = dbProfiles?.find(
      (p: any) => p.country_code === countryCode
    );
    if (!dbProfile) return false;
    const oc = orgCompliance?.find(
      (o: any) => o.compliance_profile_id === dbProfile.id
    );
    return oc ? (oc as any).enabled : false;
  };

  const getDbProfileId = (countryCode: string): string | null => {
    const dbProfile = dbProfiles?.find(
      (p: any) => p.country_code === countryCode
    );
    return dbProfile ? dbProfile.id : null;
  };

  const handleToggle = (profile: ComplianceProfile, checked: boolean) => {
    const dbId = getDbProfileId(profile.country_code);
    if (!dbId) {
      toast.error("Profile not synced. Click 'Sync Profiles' first.");
      return;
    }
    toggleMutation.mutate({ profileId: dbId, enabled: checked });
  };

  const isLoading = loadingProfiles || loadingOrg;

  const needsSync =
    !loadingProfiles &&
    COMPLIANCE_PROFILES.some(
      (p) => !dbProfiles?.find((d: any) => d.country_code === p.country_code)
    );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Compliance</h2>
        <p className="text-sm text-muted-foreground">
          Manage country standards, inspection checklists, and defect library in one place.
        </p>
      </div>

      <Tabs defaultValue="profiles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profiles">Country Profiles</TabsTrigger>
          <TabsTrigger value="checklists">Inspection Checklists</TabsTrigger>
          <TabsTrigger value="defects">Defect Library</TabsTrigger>
        </TabsList>

        <TabsContent value="profiles" className="space-y-6">
      {companyCountry && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex items-center gap-3 py-3">
            <Globe className="h-4 w-4 text-primary shrink-0" />
            <p className="text-sm text-muted-foreground flex-1">
              Compliance is driven by your Company Profile country setting. Go to <span className="font-medium text-foreground">Company Profile</span> to change.
            </p>
          </CardContent>
        </Card>
      )}

      {needsSync && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/30">
          <CardContent className="flex items-center gap-3 py-3">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-sm text-amber-800 dark:text-amber-200 flex-1">
              New compliance profiles are available. Sync to add them to the
              database.
            </p>
            <button
              onClick={seedProfiles}
              disabled={seeding}
              className="text-sm font-medium text-amber-700 dark:text-amber-300 hover:underline disabled:opacity-50"
            >
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Sync Profiles"
              )}
            </button>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {COMPLIANCE_PROFILES.map((profile) => {
            const enabled = isProfileEnabled(profile.country_code);
            const dbId = getDbProfileId(profile.country_code);

            return (
              <Card
                key={profile.country_code}
                className={
                  enabled
                    ? "border-primary/30 bg-primary/5"
                    : "opacity-75"
                }
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{profile.flag}</span>
                      <div>
                        <CardTitle className="text-sm font-medium">
                          {profile.country_name}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {profile.standards.length} standard
                          {profile.standards.length !== 1 ? "s" : ""}
                        </CardDescription>
                      </div>
                    </div>
                    <Switch
                      checked={companyCountry ? profile.country_code === companyCountry : enabled}
                      onCheckedChange={(checked) =>
                        handleToggle(profile, checked)
                      }
                      disabled={!!companyCountry || !dbId || toggleMutation.isPending}
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1">
                    {profile.standards.map((s) => (
                      <Badge
                        key={s.code}
                        variant="secondary"
                        className="text-xs"
                      >
                        {s.code}
                      </Badge>
                    ))}
                  </div>

                  {enabled && (
                    <div className="space-y-2 border-t pt-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Globe className="h-3 w-3" />
                        <span>
                          Door gaps: {profile.gap_tolerances.fire_door.head_mm}mm
                          head / {profile.gap_tolerances.fire_door.jamb_mm}mm
                          jambs / {profile.gap_tolerances.fire_door.threshold_mm}
                          mm threshold
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {profile.inspection_frequencies.map((f) => (
                          <Badge
                            key={f.asset_type}
                            variant="outline"
                            className="text-xs"
                          >
                            {f.asset_type.replace(/_/g, " ")}: {f.label}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => setDetailProfile(profile)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mt-1"
                  >
                    View full details
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
        </TabsContent>

        <TabsContent value="checklists">
          <ChecklistManager />
        </TabsContent>

        <TabsContent value="defects">
          <DefectLibraryManager />
        </TabsContent>
      </Tabs>

      {/* Detail dialog */}
      <Dialog open={!!detailProfile} onOpenChange={(open) => !open && setDetailProfile(null)}>
        {detailProfile && (
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <span className="text-2xl">{detailProfile.flag}</span>
                {detailProfile.country_name} Compliance Profile
              </DialogTitle>
              <DialogDescription>
                Full details of applicable standards, tolerances, frequencies, and compliance rules.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 pt-2">
              {/* Standards */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Applicable Standards
                </div>
                <div className="space-y-2">
                  {detailProfile.standards.map((s) => (
                    <div key={s.code} className="rounded-md border p-3 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs font-mono">
                          {s.code}
                        </Badge>
                        <span className="text-sm font-medium">{s.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{s.description}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {s.asset_types.map((at) => (
                          <Badge key={at} variant="outline" className="text-xs">
                            {at.replace(/_/g, " ")}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <Separator />

              {/* Gap Tolerances */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Ruler className="h-4 w-4 text-primary" />
                  Gap Tolerances
                </div>
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-2 font-medium text-xs">Asset Type</th>
                        <th className="text-right p-2 font-medium text-xs">Head (mm)</th>
                        <th className="text-right p-2 font-medium text-xs">Jambs (mm)</th>
                        <th className="text-right p-2 font-medium text-xs">Threshold (mm)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(detailProfile.gap_tolerances).map(([assetType, tol]) => (
                        <tr key={assetType} className="border-b last:border-0">
                          <td className="p-2 text-xs">{assetType.replace(/_/g, " ")}</td>
                          <td className="p-2 text-xs text-right font-mono">{tol.head_mm}</td>
                          <td className="p-2 text-xs text-right font-mono">{tol.jamb_mm}</td>
                          <td className="p-2 text-xs text-right font-mono">{tol.threshold_mm}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <Separator />

              {/* Inspection Frequencies */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Clock className="h-4 w-4 text-primary" />
                  Inspection Frequencies
                </div>
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-2 font-medium text-xs">Asset Type</th>
                        <th className="text-right p-2 font-medium text-xs">Interval</th>
                        <th className="text-right p-2 font-medium text-xs">Months</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailProfile.inspection_frequencies.map((f) => (
                        <tr key={f.asset_type} className="border-b last:border-0">
                          <td className="p-2 text-xs">{f.asset_type.replace(/_/g, " ")}</td>
                          <td className="p-2 text-xs text-right">{f.label}</td>
                          <td className="p-2 text-xs text-right font-mono">{f.interval_months}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <Separator />

              {/* Compliance Rules */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <AlertTriangle className="h-4 w-4 text-primary" />
                  Compliance Rules
                </div>
                <div className="rounded-md border p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Auto-flag gap violations</span>
                    <Badge variant={detailProfile.compliance_rules.auto_flag_gaps ? "default" : "secondary"} className="text-xs">
                      {detailProfile.compliance_rules.auto_flag_gaps ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Auto-flag overdue inspections</span>
                    <Badge variant={detailProfile.compliance_rules.auto_flag_overdue ? "default" : "secondary"} className="text-xs">
                      {detailProfile.compliance_rules.auto_flag_overdue ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Grace period for overdue</span>
                    <span className="font-mono">{detailProfile.compliance_rules.overdue_grace_days} days</span>
                  </div>
                </div>
              </section>

              <Separator />

              {/* Report Configuration */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <FileText className="h-4 w-4 text-primary" />
                  Report Configuration
                </div>
                <div className="rounded-md border p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Report title</span>
                    <span className="font-medium">{detailProfile.report_config.terminology.report_title}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Door terminology</span>
                    <span className="font-medium">{detailProfile.report_config.terminology.door_label}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Compliance authority</span>
                    <span className="font-medium">{detailProfile.report_config.terminology.compliance_authority}</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">Regulatory References</p>
                    <ul className="space-y-0.5">
                      {detailProfile.report_config.regulatory_references.map((ref, i) => (
                        <li key={i} className="text-xs text-muted-foreground pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-muted-foreground/50">
                          {ref}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
