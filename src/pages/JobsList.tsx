import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Briefcase, Search } from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listWorkOrders } from "@/services/workOrders";

function normalizeText(value: any) {
  return String(value || "").toLowerCase();
}

export default function JobsList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: workOrders = [], isLoading } = useQuery({
    queryKey: ["jobs-list"],
    queryFn: async () =>
      await listWorkOrders({ ordering: "-created_at", page_size: 500 }),
  });

  const jobs = useMemo(() => {
    const q = normalizeText(searchQuery);
    return (workOrders || [])
      .filter(
        (wo: any) =>
          Number(wo?.defect_count || 0) > 0 &&
          Boolean(wo?.team || wo?.assigned_to || wo?.job_number),
      )
      .filter((wo: any) => {
        if (!q) return true;
        return (
          normalizeText(wo.job_number).includes(q) ||
          normalizeText(wo.work_order_number).includes(q) ||
          normalizeText(wo.building_name).includes(q) ||
          normalizeText(wo.customer_name).includes(q) ||
          normalizeText(wo.description).includes(q)
        );
      });
  }, [workOrders, searchQuery]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
            <p className="text-muted-foreground">
              Work orders assigned to teams or individuals
            </p>
          </div>
        </div>

        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by building, customer, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9"
          />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-muted-foreground" />
              <div className="font-medium">All Jobs ({jobs.length})</div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-10 text-muted-foreground">
                Loading jobs...
              </div>
            ) : jobs.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                No jobs found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Building</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((wo: any) => (
                    <TableRow
                      key={wo.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() =>
                        navigate(
                          `/work-orders/jobs/${encodeURIComponent(String(wo.id))}/details`,
                        )
                      }
                    >
                      <TableCell className="font-medium">
                        {wo.job_number ||
                          wo.work_order_number ||
                          `JOB-${wo.id}`}
                      </TableCell>
                      <TableCell>{wo.customer_name || "N/A"}</TableCell>
                      <TableCell>{wo.building_name || "N/A"}</TableCell>
                      <TableCell className="max-w-[300px] truncate">
                        {wo.description || "N/A"}
                      </TableCell>
                      <TableCell>
                        {String(wo.status || "").replace(/_/g, " ")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
