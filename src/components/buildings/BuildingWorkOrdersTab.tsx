import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Wrench } from "lucide-react";
import { listWorkOrders } from "@/services/workOrders";

interface BuildingWorkOrdersTabProps {
  buildingId: string;
}

const statusVariant = (s: string) => {
  switch (s) {
    case "verified":
      return "default";
    case "completed":
      return "secondary";
    default:
      return "outline";
  }
};

const priorityLabel = (p: string | number | null) => {
  if (p === "high" || p === 3) return "High";
  if (p === "medium" || p === 2) return "Medium";
  return "Low";
};

export const BuildingWorkOrdersTab = ({
  buildingId,
}: BuildingWorkOrdersTabProps) => {
  const { data: workOrders, isLoading } = useQuery({
    queryKey: ["building-work-orders-tab", buildingId],
    queryFn: () => listWorkOrders({ building: buildingId }),
  });

  if (isLoading)
    return <p className="text-muted-foreground py-4">Loading...</p>;

  if (!workOrders || workOrders.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Wrench className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            No work orders for this building
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Work Order</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workOrders.map((wo) => (
              <TableRow key={wo.id}>
                <TableCell className="font-medium">
                  {wo.work_order_number}
                </TableCell>
                <TableCell className="max-w-[200px] truncate">
                  {wo.description || "-"}
                </TableCell>
                <TableCell>{priorityLabel(wo.priority)}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(wo.status)}>
                    {wo.status.replace("_", " ")}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
