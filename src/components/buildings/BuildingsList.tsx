import { useNavigate } from "react-router-dom";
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
import { Plus, Building2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface BuildingsListProps {
  customerId: string;
  buildings: any[];
}

export const BuildingsList = ({
  customerId,
  buildings,
}: BuildingsListProps) => {
  const navigate = useNavigate();
  const { canCreate } = useAuth();
  const canAddCustomer = canCreate("customers");

  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">Buildings</h3>
            {canAddCustomer && (
              <Button
                size="sm"
                onClick={() =>
                  navigate(`/buildings/new?customerId=${customerId}`)
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Building
              </Button>
            )}
          </div>

          {buildings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No buildings yet</p>
              <Button
                variant="link"
                onClick={() =>
                  navigate(`/buildings/new?customerId=${customerId}`)
                }
              >
                Add your first building
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Floors</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {buildings.map((building) => (
                  <TableRow
                    key={building.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/buildings/${building.id}`)}
                  >
                    <TableCell className="font-medium">
                      {building.name}
                    </TableCell>
                    <TableCell>{building.address}</TableCell>
                    <TableCell>{building.reference_code || "-"}</TableCell>
                    <TableCell>{building.total_floors}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
};
