import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClipboardCheck, Plus } from "lucide-react";
import { listBuildingSurveys } from "@/services/surveys";
import { format, isValid } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

function safeFormat(
  value: string | null | undefined,
  fmt: string,
  fallback = "—",
): string {
  if (!value) return fallback;
  const d = new Date(value);
  return isValid(d) ? format(d, fmt) : fallback;
}

interface BuildingSurveysTabProps {
  buildingId: string;
}

const statusVariant = (s: string) => {
  switch (s) {
    case "completed":
    case "submitted":
      return "default";
    case "in_progress":
      return "secondary";
    case "draft":
      return "outline";
    default:
      return "secondary";
  }
};

export const BuildingSurveysTab = ({ buildingId }: BuildingSurveysTabProps) => {
  const navigate = useNavigate();
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customer");

  const { data: surveys, isLoading } = useQuery({
    queryKey: ["building-surveys-tab", buildingId],
    queryFn: () => listBuildingSurveys({ building: buildingId }),
  });

  if (isLoading)
    return <p className="text-muted-foreground py-4">Loading...</p>;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold">Surveys</h3>
          {canAddCustomer && (
            <Button size="sm" onClick={() => navigate("/building-survey")}>
              <Plus className="mr-2 h-4 w-4" />
              Start New Survey
            </Button>
          )}
        </div>

        {!surveys || surveys.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <ClipboardCheck className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              No surveys yet for this building
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Survey Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {surveys.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    {safeFormat(s.survey_date, "dd MMM yyyy")}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(s.status)}>
                      {s.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/building-survey/${s.id}`)}
                      >
                        View
                      </Button>
                      {(s.status === "completed" ||
                        s.status === "submitted") && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              navigate(`/building-survey/${s.id}/report`)
                            }
                          >
                            Report
                          </Button>
                        )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
