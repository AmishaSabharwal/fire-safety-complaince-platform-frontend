import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listTimesheets,
  approveTimesheet,
  rejectTimesheet,
} from "@/services/timesheets";
import { toast } from "sonner";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";

const activityLabels: Record<string, string> = {
  survey: "Survey",
  work_order: "Work Order",
  quotation: "Quotation",
  qa_review: "QA Review",
  site_work: "Site Work",
  admin: "Admin",
  other: "Other",
};

export const TimesheetApprovals = () => {
  const queryClient = useQueryClient();
  const [rejectDialog, setRejectDialog] = useState<{
    open: boolean;
    entryId: string;
  }>({ open: false, entryId: "" });
  const [rejectionReason, setRejectionReason] = useState("");

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["timesheets", "pending"],
    queryFn: () => listTimesheets({ status: "submitted" }),
  });

  const handleApprove = async (entryId: string) => {
    try {
      await approveTimesheet(entryId);
      toast.success("Approved");
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
    } catch {
      toast.error("Failed to approve");
    }
  };

  const openRejectDialog = (entryId: string) => {
    setRejectionReason("");
    setRejectDialog({ open: true, entryId });
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }
    try {
      await rejectTimesheet(rejectDialog.entryId, rejectionReason.trim());
      toast.success("Rejected");
      setRejectDialog({ open: false, entryId: "" });
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
    } catch {
      toast.error("Failed to reject");
    }
  };

  if (isLoading)
    return (
      <div className="text-center py-8 text-muted-foreground">Loading...</div>
    );

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          No pending approvals
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Pending Approvals ({entries.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Activity</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry: any) => {
                return (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {entry.user_name || "Unknown"}
                    </TableCell>
                    <TableCell>
                      {format(new Date(entry.date), "dd MMM yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {activityLabels[entry.activity_type] ||
                          entry.activity_type}
                      </Badge>
                    </TableCell>
                    <TableCell>{entry.hours}h</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {entry.description || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => handleApprove(entry.id)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => openRejectDialog(entry.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={rejectDialog.open}
        onOpenChange={(open) =>
          setRejectDialog({ open, entryId: rejectDialog.entryId })
        }
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Timesheet Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Reason for Rejection *</Label>
            <Textarea
              placeholder="Please explain why this entry is being rejected..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              maxLength={500}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRejectDialog({ open: false, entryId: "" })}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject}>
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
