import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { ArrowRight, AlertTriangle } from "lucide-react";
import { WorkOrder } from "@/hooks/useDashboardStats";

interface WorkOrdersTableProps {
  workOrders: WorkOrder[];
  isLoading?: boolean;
  title?: string;
  description?: string;
}

const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  created: "secondary",
  in_progress: "default",
  completed: "outline",
  verified: "default",
};

const STATUS_LABELS: Record<string, string> = {
  created: "Created",
  in_progress: "In Progress",
  completed: "Completed",
  verified: "Verified",
};

const PRIORITY_LABELS: Record<number, string> = {
  1: "Low",
  2: "Medium",
  3: "High",
};

export function WorkOrdersTable({
  workOrders,
  isLoading,
  title = "Open Work Orders",
  description = "Work orders requiring attention",
}: WorkOrdersTableProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            Loading...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (workOrders.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <p>No open work orders</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/work-orders")}
        >
          View All <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Asset</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workOrders.map((wo) => (
              <TableRow key={wo.id}>
                <TableCell className="font-medium">
                  {wo.asset_reference}
                </TableCell>
                <TableCell>{wo.building_name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    {wo.priority === 3 && (
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    )}
                    <span
                      className={
                        wo.priority === 3 ? "text-destructive font-medium" : ""
                      }
                    >
                      {PRIORITY_LABELS[wo.priority || 1] || "Low"}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANTS[wo.status] || "secondary"}>
                    {STATUS_LABELS[wo.status] || wo.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
