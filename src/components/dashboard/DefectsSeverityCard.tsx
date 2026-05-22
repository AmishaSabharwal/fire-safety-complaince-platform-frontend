import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertTriangle, AlertCircle, Info } from "lucide-react";

interface DefectsSeverityCardProps {
  data: {
    critical: number;
    major: number;
    minor: number;
  };
}

export function DefectsSeverityCard({ data }: DefectsSeverityCardProps) {
  const total = data.critical + data.major + data.minor;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Defects by Severity</CardTitle>
        <CardDescription>{total} total defects found</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-destructive/10">
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </div>
            <span className="font-medium">Critical</span>
          </div>
          <span className="text-2xl font-bold text-destructive">
            {data.critical}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-orange-500/10">
              <AlertCircle className="h-4 w-4 text-orange-500" />
            </div>
            <span className="font-medium">Major</span>
          </div>
          <span className="text-2xl font-bold text-orange-500">
            {data.major}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-yellow-500/10">
              <Info className="h-4 w-4 text-yellow-500" />
            </div>
            <span className="font-medium">Minor</span>
          </div>
          <span className="text-2xl font-bold text-yellow-600">
            {data.minor}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
