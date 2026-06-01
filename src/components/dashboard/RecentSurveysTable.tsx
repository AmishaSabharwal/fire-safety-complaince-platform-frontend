import { format } from "date-fns";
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
import { Eye, ArrowRight } from "lucide-react";
import { RecentSurvey } from "@/hooks/useDashboardStats";

interface RecentSurveysTableProps {
  surveys: RecentSurvey[];
  isLoading?: boolean;
  title?: string;
  description?: string;
  showViewAll?: boolean;
}

const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  draft: "secondary",
  in_progress: "default",
  submitted: "outline",
  completed: "default",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  in_progress: "In Progress",
  submitted: "Submitted",
  completed: "Completed",
};

export function RecentSurveysTable({
  surveys,
  isLoading,
  title = "Recent Surveys",
  description = "Latest building surveys",
  showViewAll = true,
}: RecentSurveysTableProps) {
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

  if (surveys.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <p>No surveys found</p>
            <Button
              variant="link"
              className="mt-2"
              onClick={() => navigate("/surveys")}
            >
              Create your first survey
            </Button>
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
        {showViewAll && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/surveys")}
          >
            View All <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Building</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[70px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {surveys.map((survey) => (
              <TableRow key={survey.id}>
                <TableCell className="font-medium">
                  {survey.building_name}
                </TableCell>
                <TableCell>{survey.customer_name}</TableCell>
                <TableCell>
                  {format(new Date(survey.survey_date), "MMM d, yyyy")}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={STATUS_VARIANTS[survey.status] || "secondary"}
                  >
                    {STATUS_LABELS[survey.status] || survey.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate(`/surveys/${survey.id}`)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
