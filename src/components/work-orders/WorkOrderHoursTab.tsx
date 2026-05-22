import { useQuery } from "@tanstack/react-query";
import { listTimesheets } from "@/services/timesheets";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";

interface WorkOrderHoursTabProps {
  workOrderId: string;
}

export function WorkOrderHoursTab({ workOrderId }: WorkOrderHoursTabProps) {
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["wo-timesheets", workOrderId],
    queryFn: async () => {
      const data = await listTimesheets({ related_work_order: workOrderId });
      return data.map((e: any) => ({
        ...e,
        user_name: e.user_name || "Unknown",
      }));
    },
  });

  const totalHours = entries.reduce((sum, e) => sum + Number(e.hours), 0);
  const approvedHours = entries
    .filter((e) => e.status === "approved")
    .reduce((sum, e) => sum + Number(e.hours), 0);

  const STATUS_STYLES: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    submitted: "bg-primary/10 text-primary",
    approved: "bg-status-compliant/10 text-status-compliant",
    rejected: "bg-destructive/10 text-destructive",
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground mb-1">Total Hours</div>
          <div className="text-lg font-semibold">{totalHours.toFixed(1)}</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground mb-1">Approved</div>
          <div className="text-lg font-semibold">
            {approvedHours.toFixed(1)}
          </div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground mb-1">Entries</div>
          <div className="text-lg font-semibold">{entries.length}</div>
        </div>
      </div>

      {entries.length > 0 ? (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Person</TableHead>
                <TableHead className="text-xs">Hours</TableHead>
                <TableHead className="text-xs">Description</TableHead>
                <TableHead className="text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-xs">
                    {format(new Date(entry.date), "dd MMM")}
                  </TableCell>
                  <TableCell className="text-xs font-medium">
                    {entry.user_name}
                  </TableCell>
                  <TableCell className="text-xs">
                    {Number(entry.hours).toFixed(1)}h
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                    {entry.description || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${STATUS_STYLES[entry.status] || ""}`}
                    >
                      {entry.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No time logged against this work order yet.
        </div>
      )}

      <Link to="/timesheets">
        <Button variant="outline" size="sm" className="text-xs">
          <Clock className="h-3.5 w-3.5 mr-1.5" />
          Log Time
          <ExternalLink className="h-3 w-3 ml-1.5" />
        </Button>
      </Link>
    </div>
  );
}
