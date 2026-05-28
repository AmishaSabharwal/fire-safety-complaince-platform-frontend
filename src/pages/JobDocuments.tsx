import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FolderOpen } from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { WorkOrderSitePacksTab } from "@/components/work-orders/WorkOrderSitePacksTab";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getWorkOrder } from "@/services/workOrders";

export default function JobDocuments() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const workOrderId = String(id || "").trim();

  const { data: wo } = useQuery({
    queryKey: ["work-order-details", workOrderId],
    queryFn: async () => getWorkOrder(workOrderId),
    enabled: !!workOrderId,
    retry: 1,
  });

  const buildingId = String((wo as any)?.building || "").trim();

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
              <FolderOpen className="h-6 w-6" />
              Job Documents
            </h1>
            <p className="text-sm font-medium text-slate-500">
              Open site pack and job documents.
            </p>
          </div>
        </div>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <FolderOpen className="h-4 w-4 text-slate-950" />
                Site Pack Documents
              </h2>
            </div>
            <WorkOrderSitePacksTab
              workOrderId={workOrderId}
              buildingId={buildingId}
            />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
