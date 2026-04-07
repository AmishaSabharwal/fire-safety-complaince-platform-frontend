import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listBuildings } from "@/services/buildings";
import { useNavigate } from "react-router-dom";

const Buildings = () => {
  const navigate = useNavigate();

  const { data: buildings, isLoading } = useQuery({
    queryKey: ["buildings"],
    queryFn: () => listBuildings(),
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Buildings</h1>
          <p className="text-muted-foreground">View and manage buildings</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading buildings...</p>
              </div>
            ) : (buildings?.length || 0) === 0 ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No buildings yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Floors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {buildings?.map((b: any) => (
                    <TableRow
                      key={b.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/buildings/${b.id}`)}
                    >
                      <TableCell className="font-medium">{b.name}</TableCell>
                      <TableCell>{b.customers?.name ?? "-"}</TableCell>
                      <TableCell>{b.address}</TableCell>
                      <TableCell>{b.total_floors ?? 1}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Buildings;
