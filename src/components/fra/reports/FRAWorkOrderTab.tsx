import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle2, Clock, ExternalLink, FileText, Loader2, PlayCircle, ShieldCheck } from "lucide-react";
import { format } from "date-fns";
import { getWorkOrder, getWorkOrderPdf, listWorkOrderDefects } from "@/services/workOrders";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any; step: number }> = {
  created: { label: "Created", color: "bg-muted-foreground", icon: Clock, step: 0 },
  in_progress: { label: "In Progress", color: "bg-primary", icon: PlayCircle, step: 1 },
  completed: { label: "Completed", color: "bg-accent", icon: CheckCircle2, step: 2 },
  verified: { label: "Verified", color: "bg-status-compliant", icon: ShieldCheck, step: 3 },
};

const SEV_STYLES: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  major: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  minor: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20",
};

export function FRAWorkOrderTab({ workOrderId }: { workOrderId: string }) {
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);

  const { data: wo, isLoading } = useQuery({
    queryKey: ["work-order-detail", workOrderId],
    queryFn: () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
  });

  const { data: defects = [] } = useQuery({
    queryKey: ["work-order-defects", workOrderId],
    queryFn: async () => {
      const result = await listWorkOrderDefects(workOrderId);
      return Array.isArray(result) ? result : [];
    },
    enabled: !!workOrderId,
  });

  const handleViewPDF = async () => {
    setDownloading(true);
    try {
      const result = await getWorkOrderPdf(workOrderId);
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.filename || `WorkOrder_${(wo as any)?.work_order_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!wo) return <div className="text-center py-12 text-muted-foreground">Work order not found.</div>;

  const defectsArray = Array.isArray(defects) ? defects : [];
  const completedDefects = defectsArray.filter((d: any) => d.status === "completed").length;
  const totalDefects = defectsArray.length;
  const progressPct = totalDefects > 0 ? Math.round((completedDefects / totalDefects) * 100) : 0;
  const statusStep = STATUS_CONFIG[(wo as any).status]?.step || 0;

  return (
    <div className="space-y-5">
      {downloading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/30 backdrop-blur-md">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-md mt-3">Preparing PDF...</p>
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-base font-semibold">{(wo as any).work_order_number || "Work Order"}</h2>
          <Badge variant="outline" className="text-[10px] capitalize">{(wo as any).status?.replace(/_/g, " ")}</Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate(`/work-orders/${workOrderId}/details`)}>
            <ExternalLink className="h-4 w-4 mr-1.5" /> Open
          </Button>
          <Button size="sm" onClick={handleViewPDF} disabled={downloading}>
            <FileText className="h-4 w-4 mr-1.5" /> View PDF
          </Button>
        </div>
      </div>

      {/* ── Status Stepper ── */}
      <div className="flex items-center gap-1 px-2">
        {Object.entries(STATUS_CONFIG).map(([key, cfg], i) => {
          const isActive = statusStep >= cfg.step;
          const isCurrent = (wo as any).status === key;
          const Icon = cfg.icon;
          return (
            <div key={key} className="flex items-center gap-1 flex-1">
              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-colors ${isCurrent ? "bg-primary text-primary-foreground shadow-sm" : isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{cfg.label}</span>
              </div>
              {i < 3 && <div className={`flex-1 h-0.5 rounded-full ${isActive && statusStep > cfg.step ? "bg-primary/30" : "bg-border"}`} />}
            </div>
          );
        })}
      </div>

      {/* ── Summary Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <AlertTriangle className="h-3.5 w-3.5" /> Defects
          </div>
          <div className="text-lg font-semibold">{completedDefects}/{totalDefects}</div>
          {totalDefects > 0 && <Progress value={progressPct} className="h-1 mt-2" />}
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Clock className="h-3.5 w-3.5" /> Created
          </div>
          <div className="text-sm font-medium">{(wo as any).created_at ? format(new Date((wo as any).created_at), "dd MMM yyyy") : "—"}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <FileText className="h-3.5 w-3.5" /> WO Number
          </div>
          <div className="text-sm font-medium font-mono">{(wo as any).work_order_number || "—"}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> Progress
          </div>
          <div className="text-lg font-semibold">{progressPct}%</div>
        </div>
      </div>

      {/* ── Defects List ── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Defects
            <Badge variant="outline" className="ml-1 font-normal">{completedDefects}/{totalDefects}</Badge>
          </h3>
        </div>
        {defectsArray.length > 0 ? (
          <div className="space-y-2">
            {defectsArray.map((defect: any) => {
              const sevStyle = SEV_STYLES[defect.severity] || SEV_STYLES.minor;
              const isDone = defect.status === "completed";
              return (
                <div key={defect.id} className={`flex items-center gap-3 rounded-lg border p-3 ${isDone ? "opacity-60" : ""}`}>
                  <div className={`shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${isDone ? "bg-primary/10" : "bg-muted"}`}>
                    {isDone ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <AlertTriangle className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{defect.component}</span>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 border ${sevStyle}`}>{defect.severity}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{defect.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">No defects recorded.</div>
        )}
      </div>

      {(wo as any).completion_notes && (
        <div className="rounded-lg border p-4">
          <h3 className="text-xs font-medium text-muted-foreground mb-2">Completion Notes</h3>
          <p className="text-sm whitespace-pre-wrap">{(wo as any).completion_notes}</p>
        </div>
      )}
    </div>
  );
}
