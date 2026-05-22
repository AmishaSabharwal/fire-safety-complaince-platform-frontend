import { Card, CardContent } from "@/components/ui/card";

type Props = {
  created: number;
  in_progress: number;
  completed: number;
  verified: number;
  overdue: number;
};

export function WorkOrderStatsCards({
  created,
  in_progress,
  completed,
  verified,
  overdue,
}: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <Card>
        <CardContent className="pt-4">
          <div className="text-2xl font-bold">{created}</div>
          <p className="text-sm text-muted-foreground">Created</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="text-2xl font-bold">{in_progress}</div>
          <p className="text-sm text-muted-foreground">In Progress</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="text-2xl font-bold text-primary">{completed}</div>
          <p className="text-sm text-muted-foreground">Completed</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div className="text-2xl font-bold">{verified}</div>
          <p className="text-sm text-muted-foreground">Verified</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-4">
          <div
            className={`text-2xl font-bold ${overdue > 0 ? "text-destructive" : ""}`}
          >
            {overdue}
          </div>
          <p className="text-sm text-muted-foreground">Overdue</p>
        </CardContent>
      </Card>
    </div>
  );
}
