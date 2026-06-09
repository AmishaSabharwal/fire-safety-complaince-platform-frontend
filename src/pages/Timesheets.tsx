import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listTimesheets,
  deleteTimesheet,
  submitTimesheets,
} from "@/services/timesheets";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import { TimesheetEntryDialog } from "@/components/timesheets/TimesheetEntryDialog";
import { TimesheetApprovals } from "@/components/timesheets/TimesheetApprovals";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Send,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  format,
  startOfWeek,
  endOfWeek,
  addWeeks,
  eachDayOfInterval,
  isSameDay,
} from "date-fns";
import { toast } from "sonner";

const activityLabels: Record<string, string> = {
  survey: "Survey",
  work_order: "Task",
  quotation: "Quotation",
  qa_review: "QA Review",
  site_work: "Site Work",
  admin: "Admin",
  other: "Other",
};

const statusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  in_progress: "outline",
  submitted: "secondary",
  approved: "default",
  rejected: "destructive",
};

const statusLabels: Record<string, string> = {
  in_progress: "In Progress",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
};

const Timesheets = () => {
  const { user, isAdmin, isManagement, isSiteTeam } = useAuth();
  const queryClient = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  
  // Matrix: Admin and Site Team can write (Log Time / Submit)
  const canAddLog = isAdmin || isSiteTeam;
  // Matrix: Admin and Management can approve timesheets
  const canApprove = isAdmin || isManagement;

  const currentWeekStart = startOfWeek(addWeeks(new Date(), weekOffset), {
    weekStartsOn: 1,
  });
  const currentWeekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({
    start: currentWeekStart,
    end: currentWeekEnd,
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["timesheets", "my", format(currentWeekStart, "yyyy-MM-dd")],
    queryFn: () =>
      listTimesheets({
        user: user!.id,
        date_from: format(currentWeekStart, "yyyy-MM-dd"),
        date_to: format(currentWeekEnd, "yyyy-MM-dd"),
      }),
    enabled: !!user,
  });

  const dailyTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    weekDays.forEach((d) => {
      const key = format(d, "yyyy-MM-dd");
      totals[key] = entries
        .filter((e: any) => e.date === key)
        .reduce((sum: number, e: any) => sum + Number(e.hours), 0);
    });
    return totals;
  }, [entries, weekDays]);

  const weekTotal = Object.values(dailyTotals).reduce((a, b) => a + b, 0);

  const inProgressEntries = entries.filter((e: any) => e.status === "in_progress");

  const handleSubmitWeek = async () => {
    if (inProgressEntries.length === 0) {
      toast.info("No in-progress entries to submit");
      return;
    }
    const ids = inProgressEntries.map((e: any) => e.id);
    try {
      await submitTimesheets(ids);
      toast.success(`${ids.length} entries submitted for approval`);
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
    } catch {
      toast.error("Failed to submit");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTimesheet(id);
      toast.success("Entry deleted");
      queryClient.invalidateQueries({ queryKey: ["timesheets"] });
    } catch {
      toast.error("Failed to delete");
    }
  };

  const openAddForDate = (date: Date) => {
    setEditEntry(null);
    setSelectedDate(date);
    setDialogOpen(true);
  };

  const openEdit = (entry: any) => {
    setEditEntry(entry);
    setSelectedDate(undefined);
    setDialogOpen(true);
  };

  return (
    <AppLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Timesheets</h1>
            <p className="text-muted-foreground">
              Log and track your working hours
            </p>
          </div>
          {canAddLog && (
            <div className="flex gap-2">
              {inProgressEntries.length > 0 && (
                <Button variant="outline" onClick={handleSubmitWeek}>
                  <Send className="h-4 w-4 mr-2" />
                  Submit Week ({inProgressEntries.length})
                </Button>
              )}
              <Button onClick={() => openAddForDate(new Date())}>
                <Plus className="h-4 w-4 mr-2" />
                Log Time
              </Button>
            </div>
          )}
        </div>

        <Tabs defaultValue="my-time">
          <TabsList>
            <TabsTrigger value="my-time">My Timesheet</TabsTrigger>
            {canApprove && (
              <TabsTrigger value="approvals">Approvals</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="my-time" className="space-y-4">
            {/* Week navigation */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setWeekOffset((o) => o - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-medium text-sm min-w-[200px] text-center">
                {format(currentWeekStart, "dd MMM")} —{" "}
                {format(currentWeekEnd, "dd MMM yyyy")}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setWeekOffset((o) => o + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              {weekOffset !== 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setWeekOffset(0)}
                >
                  Today
                </Button>
              )}
            </div>

            {/* Daily summary cards */}
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const key = format(day, "yyyy-MM-dd");
                const total = dailyTotals[key] || 0;
                const isToday = isSameDay(day, new Date());
                return (
                  <Card
                    key={key}
                    className={`cursor-pointer transition-colors hover:border-primary/50 ${isToday ? "border-primary" : ""}`}
                    onClick={() => openAddForDate(day)}
                  >
                    <CardContent className="p-3 text-center">
                      <p className="text-xs text-muted-foreground">
                        {format(day, "EEE")}
                      </p>
                      <p className="text-sm font-medium">{format(day, "dd")}</p>
                      <p
                        className={`text-lg font-bold mt-1 ${total > 0 ? "text-primary" : "text-muted-foreground"}`}
                      >
                        {total > 0 ? `${total}h` : "—"}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Week total */}
            <div className="flex justify-end">
              <Badge variant="secondary" className="text-sm px-3 py-1">
                Week Total: {weekTotal}h
              </Badge>
            </div>

            {/* Entries table */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Time Entries</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading...
                  </div>
                ) : entries.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No entries this week. Click a day or "Log Time" to add.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead>Hours</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Status</TableHead>
                        {canAddLog && (
                          <TableHead className="text-right">Actions</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((entry: any) => (
                        <TableRow key={entry.id}>
                          <TableCell>
                            {format(new Date(entry.date), "EEE dd MMM")}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {activityLabels[entry.activity_type] ||
                                entry.activity_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {entry.hours}h
                          </TableCell>
                          <TableCell className="max-w-[250px] truncate">
                            {entry.description || "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <Badge
                                variant={
                                  statusVariant[entry.status] || "outline"
                                }
                              >
                                {statusLabels[entry.status] || entry.status}
                              </Badge>
                              {entry.status === "rejected" &&
                                entry.rejection_reason && (
                                  <span className="text-xs text-destructive">
                                    {entry.rejection_reason}
                                  </span>
                                )}
                            </div>
                          </TableCell>
                          {canAddLog && (
                            <TableCell className="text-right">
                              {entry.status === "in_progress" && (
                                <div className="flex gap-1 justify-end">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openEdit(entry)}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  {/* <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  onClick={() => handleDelete(entry.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button> */}
                                </div>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {canApprove && (
            <TabsContent value="approvals">
              <TimesheetApprovals />
            </TabsContent>
          )}
        </Tabs>
      </div>

      <TimesheetEntryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultDate={selectedDate}
        editEntry={editEntry}
        existingEntries={entries}
      />
    </AppLayout>
  );
};

export default Timesheets;
