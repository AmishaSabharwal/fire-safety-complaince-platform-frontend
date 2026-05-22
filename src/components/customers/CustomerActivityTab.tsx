import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { History } from "lucide-react";
import { getCustomerActivity } from "@/services/customers";
import { format } from "date-fns";

interface CustomerActivityTabProps {
  customerId: string;
  buildingIds: string[];
}

function safeFormat(
  value: string | null | undefined,
  fmt: string,
  fallback = "—",
): string {
  if (!value) return fallback;
  const date = new Date(value);
  return isNaN(date.getTime()) ? fallback : format(date, fmt);
}

export const CustomerActivityTab = ({
  customerId,
  buildingIds,
}: CustomerActivityTabProps) => {
  const { data: logs, isLoading } = useQuery({
    queryKey: ["customer-activity", customerId],
    queryFn: async () => {
      return await getCustomerActivity(customerId);
    },
  });

  if (isLoading)
    return <p className="text-muted-foreground py-4">Loading activity...</p>;

  if (!logs || logs.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <History className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No activity recorded yet</p>
        </CardContent>
      </Card>
    );
  }

  const actionVariant = (action: string) => {
    switch (action) {
      case "INSERT":
        return "default";
      case "UPDATE":
        return "secondary";
      case "DELETE":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 border-b border-border pb-3 last:border-0"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={actionVariant(log.action)}
                    className="text-xs"
                  >
                    {log.action}
                  </Badge>
                  <span className="text-sm font-medium">{log.table_name}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {safeFormat(log.created_at, "dd MMM yyyy HH:mm")}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
