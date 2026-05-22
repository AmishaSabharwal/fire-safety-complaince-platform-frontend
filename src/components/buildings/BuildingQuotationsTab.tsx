import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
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
import { FileText } from "lucide-react";
import { listQuotations } from "@/services/quotations";
import { format, isValid } from "date-fns";

function safeFormat(
  value: string | null | undefined,
  fmt: string,
  fallback = "—",
): string {
  if (!value) return fallback;
  const d = new Date(value);
  return isValid(d) ? format(d, fmt) : fallback;
}

interface BuildingQuotationsTabProps {
  buildingId: string;
}

const statusVariant = (s: string) => {
  switch (s) {
    case "accepted":
      return "default";
    case "sent":
      return "secondary";
    case "draft":
      return "outline";
    case "rejected":
    case "expired":
      return "destructive";
    default:
      return "secondary";
  }
};

export const BuildingQuotationsTab = ({
  buildingId,
}: BuildingQuotationsTabProps) => {
  const navigate = useNavigate();

  const { data: quotations, isLoading } = useQuery({
    queryKey: ["building-quotations-tab", buildingId],
    queryFn: () => listQuotations({ building: buildingId }),
  });

  if (isLoading)
    return <p className="text-muted-foreground py-4">Loading...</p>;

  if (!quotations || quotations.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            No quotations for this building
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
              <TableHead>Reference</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {quotations.map((q) => (
              <TableRow
                key={q.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => navigate(`/quotations/${q.id}`)}
              >
                <TableCell className="font-medium">
                  {q.quotation_number}
                </TableCell>
                <TableCell>{safeFormat(q.created_at, "dd MMM yyyy")}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(q.status)}>{q.status}</Badge>
                </TableCell>
                <TableCell className="text-right font-medium">
                  £
                  {Number(q.total_amount).toLocaleString("en-GB", {
                    minimumFractionDigits: 2,
                  })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
