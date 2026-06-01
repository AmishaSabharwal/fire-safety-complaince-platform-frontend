import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TimesheetReport } from "@/components/reports/TimesheetReport";
import { SurveyReport } from "@/components/reports/SurveyReport";
import { WorkOrderReport } from "@/components/reports/WorkOrderReport";
import { ComplianceReport } from "@/components/reports/ComplianceReport";
import { format, startOfMonth, endOfMonth } from "date-fns";

export default function Reports() {
  const now = new Date();
  const [dateFrom, setDateFrom] = useState(
    format(startOfMonth(now), "yyyy-MMM-dd"),
  );
  const [dateTo, setDateTo] = useState(format(endOfMonth(now), "yyyy-MMM-dd"));

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
            <p className="text-muted-foreground">
              View and export operational reports
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="space-y-1">
              <Label className="text-xs">From</Label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-[150px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">To</Label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-[150px]"
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue="timesheets">
          <TabsList>
            <TabsTrigger value="timesheets">Timesheets</TabsTrigger>
            <TabsTrigger value="surveys">Surveys</TabsTrigger>
            <TabsTrigger value="work-orders">Work Orders</TabsTrigger>
            <TabsTrigger value="compliance">Compliance</TabsTrigger>
          </TabsList>
          <TabsContent value="timesheets">
            <TimesheetReport dateFrom={dateFrom} dateTo={dateTo} />
          </TabsContent>
          <TabsContent value="surveys">
            <SurveyReport dateFrom={dateFrom} dateTo={dateTo} />
          </TabsContent>
          <TabsContent value="work-orders">
            <WorkOrderReport dateFrom={dateFrom} dateTo={dateTo} />
          </TabsContent>
          <TabsContent value="compliance">
            <ComplianceReport />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
