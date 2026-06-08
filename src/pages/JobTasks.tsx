import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ClipboardList } from "lucide-react";

import { JobAssign } from "@/components/jobs/jobAssign";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { getWorkOrder, listWorkOrderDefects } from "@/services/workOrders";
import { listTeamMembers } from "@/services/teams";

export default function JobTasks() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const workOrderId = String(id || "").trim();
  const focusedAssetId = searchParams.get("assetId");

  const { data: wo } = useQuery({
    queryKey: ["work-order-details", workOrderId],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const teamId = String((wo as any)?.team || "").trim();

  const { data: defects = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "defects"],
    queryFn: async () => {
      const res = await listWorkOrderDefects(workOrderId);
      return Array.isArray(res) ? res : [];
    },
    enabled: !!workOrderId,
    retry: 1,
  });

  const { data: teamMembers = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "team-members", teamId],
    queryFn: async () => {
      const res = await listTeamMembers(teamId);
      return Array.isArray(res) ? res : [];
    },
    enabled: !!teamId,
    retry: 1,
  });

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50 p-6 font-sans">
        <div className="mb-5 flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="bg-white"
            onClick={() => navigate(`/work-orders/jobs/${workOrderId}/details`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold leading-tight text-slate-950">
              <ClipboardList className="h-6 w-6" />
              Job Tasks
            </h1>
            <p className="text-sm font-medium text-slate-500">
              View and manage tasks for this job.
            </p>
          </div>
        </div>

        <JobAssign
          workOrderId={workOrderId}
          workOrderStatus={String((wo as any)?.status || "")}
          defects={defects as any}
          members={teamMembers}
          focusedAssetId={focusedAssetId}
        />
      </div>
    </AppLayout>
  );
}
