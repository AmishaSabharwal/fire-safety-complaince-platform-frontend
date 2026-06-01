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
import { ClipboardCheck } from "lucide-react";
import { listBuildingSurveys } from "@/services/surveys";
import { format } from "date-fns";

interface CustomerSurveysTabProps {
  buildingIds: string[];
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

export const CustomerSurveysTab = ({
  buildingIds,
}: CustomerSurveysTabProps) => {
  const navigate = useNavigate();

  const { data: surveys, isLoading } = useQuery({
    queryKey: ["customer-surveys", buildingIds],
    queryFn: async () => {
      if (buildingIds.length === 0) return [];
      const allSurveys = await Promise.all(
        buildingIds.map((bid) =>
          listBuildingSurveys({ building: bid }).catch(() => []),
        ),
      );
      // Flatten and sort by survey_date descending
      return allSurveys
        .flat()
        .sort(
          (a, b) =>
            new Date(b.survey_date).getTime() -
            new Date(a.survey_date).getTime(),
        );
    },
    enabled: buildingIds.length > 0,
  });

  if (isLoading)
    return <p className="text-muted-foreground py-4">Loading surveys...</p>;

  if (!surveys || surveys.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <ClipboardCheck className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            No surveys found for this customer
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
              <TableHead>Building</TableHead>
              <TableHead>Survey Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {surveys.map((s) => (
              <TableRow
                key={s.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => navigate(`/building-survey/${s.id}`)}
              >
                <TableCell className="font-medium">{s.building_name}</TableCell>
                <TableCell>
                  {format(new Date(s.survey_date), "dd MMM yyyy")}
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(s.status)}>
                    {s.status.replace("_", " ")}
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
