import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listComplianceProfiles,
  listOrganisationCompliance,
  createOrganisationCompliance,
  updateOrganisationCompliance,
  type ComplianceDbProfile,
  type OrganisationCompliance,
} from "@/services/compliance";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Loader2,
  Globe,
  ChevronRight,
  Ruler,
  Clock,
  AlertTriangle,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { ChecklistManager } from "./ChecklistManager";
import { DefectLibraryManager } from "./DefectLibraryManager";

const COUNTRY_FLAGS: Record<string, string> = {
  GB: "\u{1F1EC}\u{1F1E7}",
  AU: "\u{1F1E6}\u{1F1FA}",
  US: "\u{1F1FA}\u{1F1F8}",
  EU: "\u{1F1EA}\u{1F1FA}",
  CA: "\u{1F1E8}\u{1F1E6}",
  AE: "\u{1F1E6}\u{1F1EA}",
  IN: "\u{1F1EE}\u{1F1F3}",
  SG: "\u{1F1F8}\u{1F1EC}",
};

const isOrgComplianceEnabled = (
  oc: OrganisationCompliance | undefined,
): boolean => Boolean(oc?.enabled ?? oc?.is_active ?? false);

export function ComplianceManager() {
  const queryClient = useQueryClient();
  const [detailProfile, setDetailProfile] =
    useState<ComplianceDbProfile | null>(null);

  const { data: profiles = [], isLoading: loadingProfiles } = useQuery<
    ComplianceDbProfile[]
  >({
    queryKey: ["compliance-profiles"],
    queryFn: listComplianceProfiles,
  });

  const { data: orgCompliance = [], isLoading: loadingOrg } = useQuery<
    OrganisationCompliance[]
  >({
    queryKey: ["organisation-compliance"],
    queryFn: listOrganisationCompliance,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({
      profileId,
      enabled,
    }: {
      profileId: string;
      enabled: boolean;
    }) => {
      const existing = orgCompliance.find(
        (oc) => oc.compliance_profile === profileId,
      );
      if (existing) {
        await updateOrganisationCompliance(existing.id, { enabled });
        return;
      }
      // If there's no record and user disables, no need to create anything.
      if (!enabled) return;
      await createOrganisationCompliance({
        compliance_profile: profileId,
        enabled: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organisation-compliance"] });
      toast.success("Compliance profile updated");
    },
    onError: (error: any) => {
      toast.error("Failed to update: " + error.message);
    },
  });

  const isProfileEnabled = (profileId: string): boolean => {
    const oc = orgCompliance.find((o) => o.compliance_profile === profileId);
    return isOrgComplianceEnabled(oc);
  };

  const isLoading = loadingProfiles || loadingOrg;

  // Parse JSON fields safely
  const getStandards = (p: ComplianceDbProfile): any[] => {
    if (Array.isArray(p.standards)) return p.standards;
    if (typeof p.standards === "string")
      try {
        return JSON.parse(p.standards);
      } catch {
        return [];
      }
    return [];
  };

  const getGapTolerances = (p: ComplianceDbProfile): Record<string, any> => {
    if (typeof p.gap_tolerances === "object" && p.gap_tolerances !== null)
      return p.gap_tolerances;
    if (typeof p.gap_tolerances === "string")
      try {
        return JSON.parse(p.gap_tolerances);
      } catch {
        return {};
      }
    return {};
  };

  const getFrequencies = (p: ComplianceDbProfile): any[] => {
    if (Array.isArray(p.inspection_frequencies))
      return p.inspection_frequencies;
    if (typeof p.inspection_frequencies === "string")
      try {
        return JSON.parse(p.inspection_frequencies);
      } catch {
        return [];
      }
    return [];
  };

  const getRules = (p: ComplianceDbProfile): any => {
    if (typeof p.compliance_rules === "object" && p.compliance_rules !== null)
      return p.compliance_rules;
    if (typeof p.compliance_rules === "string")
      try {
        return JSON.parse(p.compliance_rules);
      } catch {
        return {};
      }
    return {};
  };

  const getReportConfig = (p: ComplianceDbProfile): any => {
    if (typeof p.report_config === "object" && p.report_config !== null)
      return p.report_config;
    if (typeof p.report_config === "string")
      try {
        return JSON.parse(p.report_config);
      } catch {
        return {};
      }
    return {};
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Compliance</h2>
        <p className="text-sm text-muted-foreground">
          Manage country standards, inspection checklists, and defect library in
          one place.
        </p>
      </div>

      <Tabs defaultValue="profiles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profiles">Country Profiles</TabsTrigger>
          <TabsTrigger value="checklists">Inspection Checklists</TabsTrigger>
          <TabsTrigger value="defects">Defect Library</TabsTrigger>
        </TabsList>

        <TabsContent value="profiles" className="space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : profiles.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                No compliance profiles found. Run the compliance seed SQL to
                populate.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {profiles.map((profile) => {
                const enabled = isProfileEnabled(profile.id);
                const standards = getStandards(profile);
                const gaps = getGapTolerances(profile);
                const frequencies = getFrequencies(profile);
                const flag = COUNTRY_FLAGS[profile.country_code] || "";

                return (
                  <Card
                    key={profile.id}
                    className={
                      enabled ? "border-primary/30 bg-primary/5" : "opacity-75"
                    }
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{flag}</span>
                          <div>
                            <CardTitle className="text-sm font-medium">
                              {profile.country_name}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {standards.length} standard
                              {standards.length !== 1 ? "s" : ""}
                            </CardDescription>
                          </div>
                        </div>
                        <Switch
                          checked={enabled}
                          onCheckedChange={(checked) =>
                            toggleMutation.mutate({
                              profileId: profile.id,
                              enabled: checked,
                            })
                          }
                          disabled={toggleMutation.isPending}
                        />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex flex-wrap gap-1">
                        {standards.map((s: any) => (
                          <Badge
                            key={s.code}
                            variant="secondary"
                            className="text-xs"
                          >
                            {s.code}
                          </Badge>
                        ))}
                      </div>

                      {enabled && gaps.fire_door && (
                        <div className="space-y-2 border-t pt-2">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Globe className="h-3 w-3" />
                            <span>
                              Door gaps: {gaps.fire_door.head_mm}mm head /{" "}
                              {gaps.fire_door.jamb_mm}mm jambs /{" "}
                              {gaps.fire_door.threshold_mm}mm threshold
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {frequencies.map((f: any) => (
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
      <Dialog
        open={!!detailProfile}
        onOpenChange={(open) => !open && setDetailProfile(null)}
      >
        {detailProfile && (
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <span className="text-2xl">
                  {COUNTRY_FLAGS[detailProfile.country_code] || ""}
                </span>
                {detailProfile.country_name} Compliance Profile
              </DialogTitle>
              <DialogDescription>
                Full details of applicable standards, tolerances, frequencies,
                and compliance rules.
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
                  {getStandards(detailProfile).map((s: any) => (
                    <div
                      key={s.code}
                      className="rounded-md border p-3 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="text-xs font-mono"
                        >
                          {s.code}
                        </Badge>
                        <span className="text-sm font-medium">{s.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {s.description}
                      </p>
                      {s.asset_types && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {s.asset_types.map((at: string) => (
                            <Badge
                              key={at}
                              variant="outline"
                              className="text-xs"
                            >
                              {at.replace(/_/g, " ")}
                            </Badge>
                          ))}
                        </div>
                      )}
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
                        <th className="text-left p-2 font-medium text-xs">
                          Asset Type
                        </th>
                        <th className="text-right p-2 font-medium text-xs">
                          Head (mm)
                        </th>
                        <th className="text-right p-2 font-medium text-xs">
                          Jambs (mm)
                        </th>
                        <th className="text-right p-2 font-medium text-xs">
                          Threshold (mm)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(getGapTolerances(detailProfile)).map(
                        ([assetType, tol]: [string, any]) => (
                          <tr
                            key={assetType}
                            className="border-b last:border-0"
                          >
                            <td className="p-2 text-xs">
                              {assetType.replace(/_/g, " ")}
                            </td>
                            <td className="p-2 text-xs text-right font-mono">
                              {tol.head_mm}
                            </td>
                            <td className="p-2 text-xs text-right font-mono">
                              {tol.jamb_mm}
                            </td>
                            <td className="p-2 text-xs text-right font-mono">
                              {tol.threshold_mm}
                            </td>
                          </tr>
                        ),
                      )}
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
                        <th className="text-left p-2 font-medium text-xs">
                          Asset Type
                        </th>
                        <th className="text-right p-2 font-medium text-xs">
                          Interval
                        </th>
                        <th className="text-right p-2 font-medium text-xs">
                          Months
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFrequencies(detailProfile).map((f: any) => (
                        <tr
                          key={f.asset_type}
                          className="border-b last:border-0"
                        >
                          <td className="p-2 text-xs">
                            {f.asset_type.replace(/_/g, " ")}
                          </td>
                          <td className="p-2 text-xs text-right">{f.label}</td>
                          <td className="p-2 text-xs text-right font-mono">
                            {f.interval_months}
                          </td>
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
                {(() => {
                  const rules = getRules(detailProfile);
                  return (
                    <div className="rounded-md border p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Auto-flag gap violations
                        </span>
                        <Badge
                          variant={
                            rules.auto_flag_gaps ? "default" : "secondary"
                          }
                          className="text-xs"
                        >
                          {rules.auto_flag_gaps ? "Active" : "Disabled"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Auto-flag overdue inspections
                        </span>
                        <Badge
                          variant={
                            rules.auto_flag_overdue ? "default" : "secondary"
                          }
                          className="text-xs"
                        >
                          {rules.auto_flag_overdue ? "Active" : "Disabled"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Grace period for overdue
                        </span>
                        <span className="font-mono">
                          {rules.overdue_grace_days} days
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </section>

              <Separator />

              {/* Report Configuration */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <FileText className="h-4 w-4 text-primary" />
                  Report Configuration
                </div>
                {(() => {
                  const rc = getReportConfig(detailProfile);
                  const terminology = rc.terminology || {};
                  const refs = rc.regulatory_references || [];
                  return (
                    <div className="rounded-md border p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Report title
                        </span>
                        <span className="font-medium">
                          {terminology.report_title || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Door terminology
                        </span>
                        <span className="font-medium">
                          {terminology.door_label || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Compliance authority
                        </span>
                        <span className="font-medium">
                          {terminology.compliance_authority || "N/A"}
                        </span>
                      </div>
                      {refs.length > 0 && (
                        <>
                          <Separator className="my-2" />
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground font-medium">
                              Regulatory References
                            </p>
                            <ul className="space-y-0.5">
                              {refs.map((ref: string, i: number) => (
                                <li
                                  key={i}
                                  className="text-xs text-muted-foreground pl-3 relative before:content-['\2022'] before:absolute before:left-0 before:text-muted-foreground/50"
                                >
                                  {ref}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}
              </section>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
