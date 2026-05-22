import { useQuery } from "@tanstack/react-query";
import { listAuditLogs } from "@/services/auditTrail";
import { format } from "date-fns";
import { Activity, ArrowRight } from "lucide-react";

interface WorkOrderActivityTabProps {
  workOrderId: string;
  defectIds: string[];
}

const FIELD_LABELS: Record<string, string> = {
  status: "Status",
  priority: "Priority",
  assigned_to: "Assigned To",
  team_id: "Team",
  due_date: "Due Date",
  description: "Description",
  estimated_cost: "Estimated Cost",
  actual_cost: "Actual Cost",
  completion_notes: "Completion Notes",
  started_at: "Started At",
  completed_at: "Completed At",
  verified_at: "Verified At",
  before_photo_url: "Before Photo",
  after_photo_url: "After Photo",
  notes: "Notes",
};

const SKIP_FIELDS = [
  "updated_at",
  "created_at",
  "id",
  "work_order_id",
  "asset_id",
  "survey_id",
  "quotation_id",
];

function getChangedFields(
  oldVals: any,
  newVals: any,
): { field: string; from: any; to: any }[] {
  if (!oldVals || !newVals) return [];
  const changes: { field: string; from: any; to: any }[] = [];
  for (const key of Object.keys(newVals)) {
    if (SKIP_FIELDS.includes(key)) continue;
    if (JSON.stringify(oldVals[key]) !== JSON.stringify(newVals[key])) {
      changes.push({
        field: FIELD_LABELS[key] || key.replace(/_/g, " "),
        from: oldVals[key],
        to: newVals[key],
      });
    }
  }
  return changes;
}

function formatValue(val: any): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
}

function safeFormat(
  value: string | null | undefined,
  fmt: string,
  fallback = "—",
): string {
  if (!value) return fallback;
  const date = new Date(value);
  return isNaN(date.getTime()) ? fallback : format(date, fmt);
}

export function WorkOrderActivityTab({
  workOrderId,
  defectIds,
}: WorkOrderActivityTabProps) {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["wo-activity", workOrderId, defectIds],
    queryFn: async () => {
      // Fetch WO logs
      const woResult = await listAuditLogs({
        object_id: workOrderId,
        model_name: "work_orders",
      });
      const woLogs = woResult.results || [];

      // Fetch defect logs
      let defectLogs: any[] = [];
      if (defectIds.length > 0) {
        for (const defectId of defectIds) {
          const defectResult = await listAuditLogs({
            object_id: defectId,
            model_name: "work_order_defects",
          });
          defectLogs = defectLogs.concat(defectResult.results || []);
        }
      }

      const allLogs = [...woLogs, ...defectLogs].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );

      return allLogs.map((log) => ({
        ...log,
        user_name: log.user_name || log.user_email || "System",
        is_defect: (log.model_name || log.table_name) === "work_order_defects",
      }));
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        No activity recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {logs.map((log, i) => {
        const changes =
          log.action === "UPDATE"
            ? getChangedFields(log.old_values, log.new_values)
            : [];
        return (
          <div key={log.id} className="flex gap-3 py-2.5">
            <div className="flex flex-col items-center">
              <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center shrink-0">
                <Activity className="h-3 w-3 text-muted-foreground" />
              </div>
              {i < logs.length - 1 && (
                <div className="w-px flex-1 bg-border mt-1" />
              )}
            </div>
            <div className="flex-1 min-w-0 pb-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium">
                  {log.user_name}
                  <span className="text-muted-foreground font-normal ml-1.5">
                    {log.action.toLowerCase()}d{" "}
                    {log.is_defect ? "defect" : "work order"}
                  </span>
                </span>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {safeFormat(log.created_at, "dd MMM HH:mm")}
                </span>
              </div>
              {changes.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  {changes.slice(0, 5).map((c, ci) => (
                    <div
                      key={ci}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground"
                    >
                      <span className="font-medium text-foreground/70">
                        {c.field}:
                      </span>
                      <span className="truncate max-w-[100px]">
                        {formatValue(c.from)}
                      </span>
                      <ArrowRight className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate max-w-[100px] text-foreground">
                        {formatValue(c.to)}
                      </span>
                    </div>
                  ))}
                  {changes.length > 5 && (
                    <span className="text-[10px] text-muted-foreground">
                      +{changes.length - 5} more changes
                    </span>
                  )}
                </div>
              )}
              {log.action === "INSERT" && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {log.is_defect
                    ? "Defect added to work order"
                    : "Work order created"}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
