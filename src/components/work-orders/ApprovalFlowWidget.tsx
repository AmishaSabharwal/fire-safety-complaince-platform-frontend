import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, XCircle, ChevronRight } from "lucide-react";
import { format } from "date-fns";

type Props = { workOrderId: string };

export function ApprovalFlowWidget({ workOrderId }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: records = [] } = useQuery({
    queryKey: ["approval-records", workOrderId],
    queryFn: async () => {
      try {
        const res = await api.get<{ data: any[] }>(
          `/api/work-orders/${workOrderId}/approval-records/`,
        );
        return Array.isArray(res.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];
      } catch (error) {
        console.error("Failed to fetch approval records:", error);
        return [];
      }
    },
  });

  if (records.length === 0) return null;

  const workflow = (records[0] as any)?.workflow;
  const steps: any[] = workflow?.steps || [];

  const handleApprove = async (recordId: string) => {
    try {
      await api.patch(
        `/api/work-orders/${workOrderId}/approval-records/${recordId}/`,
        {
          status: "approved",
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
        },
      );
      toast.success("Step approved");
      queryClient.invalidateQueries({
        queryKey: ["approval-records", workOrderId],
      });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const statusIcon = (status: string) => {
    if (status === "approved")
      return <CheckCircle2 className="h-3.5 w-3.5 text-primary" />;
    if (status === "rejected")
      return <XCircle className="h-3.5 w-3.5 text-destructive" />;
    return <Clock className="h-3.5 w-3.5 text-muted-foreground" />;
  };

  const allApproved = records.every((r: any) => r.status === "approved");

  return (
    <div className="rounded-lg border p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Approval Flow
        </h3>
        {allApproved ? (
          <Badge variant="default" className="text-[10px]">
            Fully Approved
          </Badge>
        ) : (
          <Badge variant="secondary" className="text-[10px]">
            In Progress
          </Badge>
        )}
      </div>

      <div className="space-y-2">
        {records.map((record: any, i: number) => {
          const stepLabel =
            steps[record.step_index]?.label || `Step ${record.step_index + 1}`;
          const stepRole = steps[record.step_index]?.role || "";
          const isCurrentStep =
            i === 0 || records[i - 1]?.status === "approved";
          const canApprove = record.status === "pending" && isCurrentStep;

          return (
            <div key={record.id} className="flex items-center gap-2">
              {statusIcon(record.status)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium">{stepLabel}</span>
                  {stepRole && (
                    <span className="text-[10px] text-muted-foreground">
                      ({stepRole})
                    </span>
                  )}
                </div>
                {record.status === "approved" && record.approved_at && (
                  <span className="text-[10px] text-muted-foreground">
                    {format(new Date(record.approved_at), "dd MMM HH:mm")}
                  </span>
                )}
              </div>
              {canApprove && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 text-[10px] px-2"
                  onClick={() => handleApprove(record.id)}
                >
                  Approve <ChevronRight className="h-3 w-3 ml-0.5" />
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
