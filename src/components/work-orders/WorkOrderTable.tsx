import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SortableTableHead } from "@/components/ui/sortable-table-head";
import { AlertTriangle, Wrench, Loader2 } from "lucide-react";
import { format, isPast, isValid } from "date-fns";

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

export type WorkOrderWithDetails = {
  id: string;
  description: string | null;
  status: string;
  priority: number | null;
  created_at: string;
  due_date: string | null;
  asset_reference: string;
  building_name: string;
  customer_id: string | null;
  customer_name: string;
};

type Props = {
  orders: WorkOrderWithDetails[];
  isLoading: boolean;
  sortColumn: string;
  sortDirection: "asc" | "desc";
  onSort: (col: string) => void;
  total: number;
};

export function WorkOrderTable({
  orders,
  isLoading,
  sortColumn,
  sortDirection,
  onSort,
  total,
}: Props) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Wrench className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No work orders found</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <SortableTableHead
            column="asset"
            label="Asset"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="customer"
            label="Customer"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="building"
            label="Building"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="description"
            label="Description"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="priority"
            label="Priority"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="status"
            label="Status"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="due_date"
            label="Due Date"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <SortableTableHead
            column="created"
            label="Created"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((wo) => {
          const isOverdue =
            wo.due_date &&
            wo.status !== "verified" &&
            wo.status !== "completed" &&
            isPast(new Date(wo.due_date));
          return (
            <TableRow
              key={wo.id}
              className="cursor-pointer hover:bg-muted/50"
              onClick={() => navigate(`/work-orders/${wo.id}`)}
            >
              <TableCell className="font-medium">
                {wo.asset_reference}
              </TableCell>
              <TableCell>{wo.customer_name}</TableCell>
              <TableCell>{wo.building_name}</TableCell>
              <TableCell className="max-w-[200px] truncate">
                {wo.description || "—"}
              </TableCell>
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
                <div className="flex items-center gap-1.5">
                  <Badge variant={STATUS_VARIANTS[wo.status] || "secondary"}>
                    {STATUS_LABELS[wo.status] || wo.status}
                  </Badge>
                  {isOverdue && (
                    <Badge
                      variant="destructive"
                      className="text-[10px] px-1.5 py-0"
                    >
                      Overdue
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {wo.due_date ? (
                  <span
                    className={isOverdue ? "text-destructive font-medium" : ""}
                  >
                    {format(new Date(wo.due_date), "dd MMM yyyy")}
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>
                {format(new Date(wo.created_at), "dd MMM yyyy")}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
