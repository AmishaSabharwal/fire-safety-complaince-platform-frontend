import { useState, useEffect } from "react";
import {
  getInspectionCoverage,
  getDefectKPIs,
  getOverdueKPIs,
} from "@/services/dashboard";
import { SurveyStatusChart } from "@/components/dashboard/SurveyStatusChart";
import { DefectDetectionChart } from "@/components/dashboard/DefectDetectionChart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const SurveyProgressCard = () => {
  const [surveyData, setSurveyData] = useState({
    draft: 0,
    in_progress: 0,
    completed: 0,
    submitted: 0,
  });

  useEffect(() => {
    const loadSurveyCoverage = async () => {
      try {
        const res = await getInspectionCoverage();

        setSurveyData({
          draft: res.breakdown.draft || 0,
          in_progress: res.breakdown.in_progress || 0,
          completed: res.breakdown.completed || 0,
          submitted: res.breakdown.submitted || 0,
        });
      } catch (err) {
        console.error("Inspection coverage error:", err);
      }
    };

    loadSurveyCoverage();
  }, []);

  return <SurveyStatusChart data={surveyData} />;
};

export const DefectDetectionCard = () => {
  const [defectData, setDefectData] = useState({
    closed: 0,
    in_progress: 0,
    pending: 0,
  });

  useEffect(() => {
    const loadDefectKPIs = async () => {
      try {
        const res = await getDefectKPIs();

        setDefectData({
          closed: res.closed_defects || 0,
          in_progress: res.defect_work_in_progress || 0,
          pending: res.pending_defects || 0,
        });
      } catch (err) {
        console.error("Defect KPI error:", err);
      }
    };

    loadDefectKPIs();
  }, []);

  return <DefectDetectionChart data={defectData} />;
};

// ─── Compact High-End SaaS Risk Matrix ────────────────────────────────────────
export const OverdueKPICard = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getOverdueKPIs().then(setData).catch(console.error);
  }, []);

  if (!data) return <Skeleton className="h-[250px] w-full rounded-xl" />;

  return (
    <Card className="border border-border/50 bg-card shadow-sm flex flex-col">
      <CardHeader className="pb-3 pt-5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
              System Risk Vectors
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Real-time bottleneck telemetry
            </CardDescription>
          </div>
          <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0 space-y-2.5">
        {/* Row 1: Overdue Work Orders */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Overdue Work Orders
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Requires immediate execution
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-destructive">
              {data.overdue_work_orders}
            </span>
            <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Critical
            </span>
          </div>
        </div>

        {/* Row 2: Work Orders Due This Week */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Work Orders Due This Week
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Upcoming maintenance milestones
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-amber-600">
              {data.work_orders_due_this_week}
            </span>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Warning
            </span>
          </div>
        </div>

        {/* Row 3: Assets Overdue Inspection */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Assets Overdue Inspection
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Compliance timeline breached
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-destructive">
              {data.assets_overdue_inspection}
            </span>
            <span className="text-[10px] font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Critical
            </span>
          </div>
        </div>

        {/* Row 4: Assets Due Next 30 Days */}
        <div className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-secondary/5 hover:bg-secondary/10 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Assets Due Next 30 Days
            </span>
            <span className="text-[10px] text-muted-foreground mt-0.5">
              Long-term compliance queue
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">
              {data.assets_inspection_due_30d}
            </span>
            <span className="text-[10px] font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded uppercase tracking-wider">
              Pipeline
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
