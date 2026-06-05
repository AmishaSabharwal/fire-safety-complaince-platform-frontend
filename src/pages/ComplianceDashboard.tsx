import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  Clock,
  AlertTriangle,
  ClipboardCheck,
  Bug,
} from "lucide-react";
import { useAssetComplianceKPIs } from "@/hooks/useDashboardStats";
import { ComplianceChart } from "@/components/dashboard/ComplianceChart";
import {
  SurveyProgressCard,
  DefectDetectionCard,
  OverdueKPICard,
} from "@/components/dashboard/ComplianceOfficerWidgets";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { useAuth } from "@/hooks/useAuth";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { getOverdueKPIs, getDefectKPIs } from "@/services/dashboard";

export default function ComplianceDashboard() {
  const { isComplianceOfficer, isAdmin, isManagement } = useAuth();
  const isAllowed = isComplianceOfficer || isAdmin || isManagement;

  const { data: assetComplianceKPIs } = useAssetComplianceKPIs(isAllowed);
  const [overdueKPIs, setOverdueKPIs] = useState<any>(null);
  const [defectKPIs, setDefectKPIs] = useState<any>(null);

  useEffect(() => {
    if (isAllowed) {
      Promise.all([getOverdueKPIs(), getDefectKPIs()])
        .then(([overdue, defect]) => {
          setOverdueKPIs(overdue);
          setDefectKPIs(defect);
        })
        .catch(console.error);
    }
  }, [isAllowed]);



  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Compliance</h1>
          <p className="text-muted-foreground">
            Building-level compliance overview
          </p>
        </div>

        {/* Global Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatsCard
                title="Overall Compliance Rate"
                value={`${assetComplianceKPIs?.compliance_rate || 0}%`}
                description="Percentage of compliant assets system-wide"
                icon={ClipboardCheck}
                iconClassName="text-green-500"
              />
              <StatsCard
                title="Non-Compliant Assets"
                value={assetComplianceKPIs?.non_compliant || 0}
                description="Infrastructure items requiring remediation"
                icon={AlertTriangle}
                iconClassName="text-destructive"
              />
              <StatsCard
                title="Assets Overdue Inspection"
                value={overdueKPIs?.assets_overdue_inspection || 0}
                description="Assets past scheduled inspection date"
                icon={Clock}
                iconClassName="text-amber-500"
              />
              <StatsCard
                title="Open Defects"
                value={
                  (defectKPIs?.pending_defects || 0) +
                  (defectKPIs?.defect_work_in_progress || 0)
                }
                description="Unresolved defects requiring action"
                icon={Bug}
                iconClassName="text-destructive"
              />
            </div>

            {/* Compliance Officer Rich Widgets */}
            {(isComplianceOfficer || isAdmin || isManagement) && (
              <div className="space-y-6 mt-8 mb-8">
                {/* Grid 1: Compliance Breakdown & Survey Pipeline */}
                <div className="space-y-3">
                  <SectionHeader
                    icon={ClipboardCheck}
                    title="Asset Compliance & Pipeline"
                    subtitle="Overview of asset compliance status distribution and survey progress tracking"
                  />
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      {assetComplianceKPIs ? (
                        <ComplianceChart data={assetComplianceKPIs} />
                      ) : (
                        <div className="h-[300px] w-full rounded-xl bg-muted/20 animate-pulse" />
                      )}
                    </div>
                    <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                      <SurveyProgressCard />
                    </div>
                  </div>
                </div>

                {/* Grid 2: Defect Resolution & Overdue Items */}
                <div className="space-y-3">
                  <SectionHeader
                    icon={Bug}
                    title="Defects & Risk Vectors"
                    subtitle="Tracking anomaly resolution accuracy and critical exception flags"
                  />
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="p-4 border border-border/50 bg-card rounded-xl shadow-sm">
                      <DefectDetectionCard />
                    </div>
                    <div>
                      <OverdueKPICard />
                    </div>
                  </div>
                </div>
              </div>
            )}
      </div>
    </AppLayout>
  );
}
