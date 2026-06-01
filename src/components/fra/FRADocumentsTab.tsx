import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ProjectSummaryReport } from "@/components/fra/reports/ProjectSummaryReport";
import { downloadFRAProjectSummaryPdf } from "@/services/fra";
import { downloadBuildingSurveyReportPdf } from "@/services/surveys";
import { downloadQuotationPdf } from "@/services/quotations";
import { getWorkOrderPdf } from "@/services/workOrders";
import { useToast } from "@/hooks/use-toast";
import {
  Download,
  Eye,
  FileText,
  FileBadge,
  Banknote,
  Wrench,
  CheckCircle2,
  Clock,
  Lock,
} from "lucide-react";

interface FRADocumentsTabProps {
  fra: any;
  relatedSurvey?: any;
  relatedQuotations?: any[];
  relatedWorkOrders?: any[];
}

// ─── helper ────────────────────────────────────────────────────────────────
function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ─── Locked placeholder block ────────────────────────────────────────────────
function LockedReportBlock({
  icon: Icon,
  label,
  description,
}: {
  icon: React.ElementType;
  label: string;
  description: string;
}) {
  return (
    <Card className="opacity-50 border-dashed">
      <CardContent className="flex items-center gap-4 py-5 px-5">
        <div className="flex-shrink-0 bg-muted p-3 rounded-xl">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-muted-foreground">{label}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
        <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      </CardContent>
    </Card>
  );
}

// ─── Individual Report Block ─────────────────────────────────────────────────
function ReportBlock({
  icon: Icon,
  iconBg,
  iconColor,
  label,
  badge,
  badgeVariant = "secondary",
  meta,
  onView,
  onDownload,
  downloading,
}: {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  label: string;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "outline" | "destructive";
  meta?: string;
  onView?: () => void;
  onDownload?: () => void;
  downloading?: boolean;
}) {
  return (
    <Card className="border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="flex items-center gap-4 py-5 px-5">
        {/* Icon */}
        <div className={`flex-shrink-0 p-3 rounded-xl ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold truncate">{label}</p>
            {badge && (
              <Badge
                variant={badgeVariant}
                className="text-[10px] capitalize px-1.5 py-0"
              >
                {badge.replace(/_/g, " ")}
              </Badge>
            )}
          </div>
          {meta && (
            <p className="text-xs text-muted-foreground mt-0.5">{meta}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {onView && (
            <Button
              variant="outline"
              size="sm"
              onClick={onView}
              className="gap-1.5 text-xs h-8"
            >
              <Eye className="h-3.5 w-3.5" />
              View
            </Button>
          )}
          {onDownload && (
            <Button
              size="sm"
              onClick={onDownload}
              disabled={downloading}
              className="gap-1.5 text-xs h-8"
            >
              {downloading ? (
                <Clock className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Download
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export function FRADocumentsTab({
  fra,
  relatedSurvey,
  relatedQuotations = [],
  relatedWorkOrders = [],
}: FRADocumentsTabProps) {
  const { toast } = useToast();
  const [showProjectSummary, setShowProjectSummary] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());

  // ── survey: show if a building survey exists (any status)
  const hasSurvey = !!relatedSurvey;
  // survey report download: only if survey is submitted/completed
  const surveyDownloadable =
    hasSurvey && ["submitted", "completed"].includes(relatedSurvey?.status);

  // ── helpers for download state
  const startDownload = (key: string) =>
    setDownloadingIds((prev) => new Set(prev).add(key));
  const stopDownload = (key: string) =>
    setDownloadingIds((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });

  // ── Project Summary: direct PDF download (single API call)
  const handleDownloadProjectSummary = async () => {
    const key = `summary-${fra.id}`;
    startDownload(key);
    try {
      await downloadFRAProjectSummaryPdf(fra.id, fra.job_number);
    } catch {
      toast({
        title: "Download Failed",
        description: "Could not generate Project Summary PDF.",
        variant: "destructive",
      });
    } finally {
      stopDownload(key);
    }
  };

  // ── Survey PDF download
  const handleDownloadSurvey = async () => {
    const key = `survey-${relatedSurvey.id}`;
    startDownload(key);
    try {
      await downloadBuildingSurveyReportPdf(relatedSurvey.id);
    } catch {
      toast({
        title: "Download Failed",
        description: "Could not download survey report.",
        variant: "destructive",
      });
    } finally {
      stopDownload(key);
    }
  };

  // ── Quotation PDF download
  const handleDownloadQuotation = async (quotation: any) => {
    const key = `quote-${quotation.id}`;
    startDownload(key);
    try {
      await downloadQuotationPdf(quotation.id);
    } catch {
      toast({
        title: "Download Failed",
        description: "Could not download quotation PDF.",
        variant: "destructive",
      });
    } finally {
      stopDownload(key);
    }
  };

  // ── Work Order PDF download
  const handleDownloadWorkOrder = async (wo: any) => {
    const key = `wo-${wo.id}`;
    startDownload(key);
    try {
      const result = await getWorkOrderPdf(wo.id);
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.filename || `WorkOrder_${wo.work_order_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast({
        title: "Download Failed",
        description: "Could not download work order PDF.",
        variant: "destructive",
      });
    } finally {
      stopDownload(key);
    }
  };

  const totalReports =
    1 +
    (hasSurvey ? 1 : 0) +
    relatedQuotations.length +
    relatedWorkOrders.length;

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Generated Reports</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Reports unlock automatically as the project progresses through
              each stage.
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {totalReports} report{totalReports !== 1 ? "s" : ""}
          </Badge>
        </div>

        {/* ── 1. Project Summary (always visible) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Stage 1 — Project Summary
            </span>
          </div>
          <ReportBlock
            icon={FileText}
            iconBg="bg-blue-100"
            iconColor="text-blue-600"
            label="Project Summary Report"
            badge={fra.status}
            badgeVariant="secondary"
            meta={`Created ${formatDate(fra.created_at)} • ${fra.fra_type?.replace(/_/g, " ")}`}
            onView={() => setShowProjectSummary(true)}
            onDownload={handleDownloadProjectSummary}
          />
        </div>

        {/* ── 2. Survey Report */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {hasSurvey ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <Clock className="h-4 w-4 text-muted-foreground" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Stage 2 — Survey Report
            </span>
          </div>
          {hasSurvey ? (
            <ReportBlock
              icon={FileBadge}
              iconBg="bg-indigo-100"
              iconColor="text-indigo-600"
              label="Survey Report"
              badge={relatedSurvey.status}
              badgeVariant={surveyDownloadable ? "default" : "secondary"}
              meta={`Survey date: ${formatDate(relatedSurvey.survey_date)} • ${relatedSurvey.progress_percentage ?? 0}% complete`}
              onDownload={surveyDownloadable ? handleDownloadSurvey : undefined}
              downloading={downloadingIds.has(`survey-${relatedSurvey.id}`)}
            />
          ) : (
            <LockedReportBlock
              icon={FileBadge}
              label="Survey Report"
              description="Available once the survey phase begins."
            />
          )}
        </div>

        {/* ── 3. Quotation Reports */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {relatedQuotations.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <Clock className="h-4 w-4 text-muted-foreground" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Stage 3 — Quotation
            </span>
          </div>
          {relatedQuotations.length > 0 ? (
            <div className="space-y-2">
              {relatedQuotations.map((q: any) => (
                <ReportBlock
                  key={q.id}
                  icon={Banknote}
                  iconBg="bg-yellow-100"
                  iconColor="text-yellow-600"
                  label={`Quotation ${q.quotation_number}`}
                  badge={q.status}
                  badgeVariant={
                    q.status === "accepted" ? "default" : "secondary"
                  }
                  meta={`Generated ${formatDate(q.created_at)}`}
                  onDownload={() => handleDownloadQuotation(q)}
                  downloading={downloadingIds.has(`quote-${q.id}`)}
                />
              ))}
            </div>
          ) : (
            <LockedReportBlock
              icon={Banknote}
              label="Quotation Report"
              description="Available once a quotation is generated from the survey."
            />
          )}
        </div>

        {/* ── 4. Work Order Reports */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {relatedWorkOrders.length > 0 ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <Clock className="h-4 w-4 text-muted-foreground" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Stage 4 — Work Order
            </span>
          </div>
          {relatedWorkOrders.length > 0 ? (
            <div className="space-y-2">
              {relatedWorkOrders.map((wo: any) => (
                <ReportBlock
                  key={wo.id}
                  icon={Wrench}
                  iconBg="bg-orange-100"
                  iconColor="text-orange-600"
                  label={`Work Order ${wo.work_order_number}`}
                  badge={wo.status}
                  badgeVariant={
                    wo.status === "completed" ? "default" : "secondary"
                  }
                  meta={`Scheduled ${formatDate(wo.start_date)} → ${formatDate(wo.due_date)}`}
                  onDownload={() => handleDownloadWorkOrder(wo)}
                  downloading={downloadingIds.has(`wo-${wo.id}`)}
                />
              ))}
            </div>
          ) : (
            <LockedReportBlock
              icon={Wrench}
              label="Work Order Report"
              description="Available once a work order is created from the quotation."
            />
          )}
        </div>
      </div>

      {/* Project Summary Dialog */}
      <Dialog open={showProjectSummary} onOpenChange={setShowProjectSummary}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-0 border-0 bg-transparent shadow-none">
          <DialogTitle className="sr-only">Project Summary Report</DialogTitle>
          <ProjectSummaryReport fra={fra} />
        </DialogContent>
      </Dialog>
    </>
  );
}
