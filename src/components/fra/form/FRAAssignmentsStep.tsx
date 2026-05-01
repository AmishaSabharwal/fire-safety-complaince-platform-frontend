import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { listUsers } from "@/services/users";
import { listAssets } from "@/services/assets";
import { Loader2, User } from "lucide-react";

export const FRAAssignmentsStep = ({ form }: { form: UseFormReturn<any> }) => {
  const assetsScope = form.watch("assets_scope") || [];
  const selectedBuilding = form.watch("building");
  const selectedFloors = form.watch("floors") || [];

  // Fetch Users (Surveyors)
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["users", "surveyors"],
    queryFn: () => listUsers(), // Ideally filtered by role surveyor
  });

  // Fetch Assets to get their references for the table
  const { data: assets, isLoading: assetsLoading } = useQuery({
    queryKey: ["assets", "assignment-details", selectedBuilding, selectedFloors],
    queryFn: () => listAssets({ building: selectedBuilding, floor__in: selectedFloors.join(",") }),
    enabled: !!selectedBuilding && selectedFloors.length > 0,
  });

  const updateAssignment = (assetId: string, field: string, value: string) => {
    const current = [...assetsScope];
    const index = current.findIndex((a) => a.asset === assetId);
    if (index > -1) {
      current[index] = { ...current[index], [field]: value };
      form.setValue("assets_scope", current);
    }
  };

  const getAssetRef = (assetId: string) => {
    const asset = assets?.find((a) => a.id === assetId);
    return asset ? `${asset.asset_reference} (${asset.floor_name})` : "Loading...";
  };

  if (assetsLoading || usersLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading assignment details...</p>
      </div>
    );
  }

  if (assetsScope.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No assets selected in the Scope step.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Asset Reference</TableHead>
              <TableHead>Assign Surveyor</TableHead>
              <TableHead className="w-[200px]">Individual Due Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assetsScope.map((as: any, index: number) => (
              <TableRow key={as.asset}>
                <TableCell className="font-medium">
                  {getAssetRef(as.asset)}
                </TableCell>
                <TableCell>
                  <Select 
                    onValueChange={(val) => updateAssignment(as.asset, "surveyor", val)} 
                    value={as.surveyor || ""}
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Select Surveyor" />
                    </SelectTrigger>
                    <SelectContent>
                      {users?.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3" />
                            {u.full_name || u.email}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Input 
                    type="date" 
                    className="h-9"
                    value={as.due_date || ""}
                    onChange={(e) => updateAssignment(as.asset, "due_date", e.target.value)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
