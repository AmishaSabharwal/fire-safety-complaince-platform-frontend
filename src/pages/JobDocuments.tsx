import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText, FolderOpen } from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  getBuilding,
  listBuildingSitePackDocuments,
} from "@/services/buildings";
import { getWorkOrder } from "@/services/workOrders";

function fileName(doc: any) {
  return doc?.file_name || doc?.name || doc?.label || "Site pack document";
}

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

  useQuery({
    queryKey: ["work-order-details", workOrderId, "building", buildingId],
    queryFn: async () => getBuilding(buildingId),
    enabled: !!buildingId,
    retry: 1,
  });

  const { data: sitePacks = [] } = useQuery({
    queryKey: ["work-order-details", workOrderId, "site-packs", buildingId],
    queryFn: async () => listBuildingSitePackDocuments(buildingId),
    enabled: !!buildingId,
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
              <Badge variant="secondary" className="font-bold">
                {sitePacks.length} Files
              </Badge>
            </div>

            {sitePacks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                No site pack documents found for this work order building.
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {sitePacks.map((doc: any) => (
                  <a
                    key={doc.id}
                    href={doc.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 transition hover:border-slate-950 hover:bg-slate-50"
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-950">
                        {fileName(doc)}
                      </div>
                      <div className="mt-1 truncate text-xs font-medium text-slate-500">
                        {doc.label || doc.key || "Site pack"}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
