import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, MapPin, BuildingIcon, CheckCheck } from "lucide-react";
import { FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export const ProjectBuildingFloorStep = ({ form }: { form: UseFormReturn<any> }) => {
    const selectedCustomer = form.watch("customer");
    const selectedBuilding = form.watch("building");

    const { data: buildings, isLoading: buildingsLoading } = useQuery({
        queryKey: ["buildings", selectedCustomer],
        queryFn: () => listBuildings({ customer: selectedCustomer }),
        enabled: !!selectedCustomer,
    });

    const { data: floors = [], isLoading: floorsLoading } = useQuery({
        queryKey: ["floors", selectedBuilding],
        queryFn: () => listFloors({ building: selectedBuilding }),
        enabled: !!selectedBuilding,
    });

    if (!selectedCustomer) {
        return <div className="text-muted-foreground">Please select a customer first.</div>;
    }

    return (
        <div className="space-y-8">
            <div className="space-y-4">
                <h3 className="text-lg font-semibold">Select Building</h3>
                {buildingsLoading ? (
                    <div className="flex justify-center py-4">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                ) : buildings?.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No buildings found for this customer.</p>
                ) : (
                    <FormField
                        control={form.control}
                        name="building"
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                                        {buildings?.map((building) => (
                                            <Card
                                                key={building.id}
                                                className={`cursor-pointer transition-all hover:border-primary/50 relative overflow-hidden ${field.value === building.id
                                                    ? "border-primary ring-1 ring-primary shadow-sm bg-primary/5"
                                                    : "border-border"
                                                    }`}
                                                onClick={() => {
                                                    field.onChange(building.id);
                                                    form.setValue("floors", []);
                                                    form.setValue("assets_scope", []);
                                                }}
                                            >
                                                {field.value === building.id && (
                                                    <div className="absolute top-0 right-0 p-1 bg-primary text-primary-foreground rounded-bl-lg">
                                                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        </svg>
                                                    </div>
                                                )}
                                                <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                                                    <div className="h-10 w-10 flex items-center justify-center text-primary bg-primary/10 rounded-full">
                                                        <BuildingIcon className="h-5 w-5" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold text-sm">{building.name}</h4>
                                                        <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
                                                            <MapPin className="h-3 w-3" />
                                                            {building.address || "No address provided"}
                                                        </p>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
            </div>

            {selectedBuilding && (
                <div className="space-y-4 pt-4 border-t">
                    {floorsLoading ? (
                        <>
                            <h3 className="text-lg font-semibold">Select Floor(s)</h3>
                            <div className="flex justify-center py-4">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                        </>
                    ) : floors?.length === 0 ? (
                        <>
                            <h3 className="text-lg font-semibold">Select Floor(s)</h3>
                            <p className="text-sm text-muted-foreground">No floors found for this building.</p>
                        </>
                    ) : (
                        <FormField
                            control={form.control}
                            name="floors"
                            render={({ field }) => {
                                const currentSelections = field.value || [];
                                const toggleFloor = (floorId: string) => {
                                    if (currentSelections.includes(floorId)) {
                                        field.onChange(currentSelections.filter((id: string) => id !== floorId));
                                    } else {
                                        field.onChange([...currentSelections, floorId]);
                                    }
                                };

                                const selectAll = () => {
                                    field.onChange(floors.map(f => f.id));
                                };

                                const deselectAll = () => {
                                    field.onChange([]);
                                };

                                const isAllSelected = floors.length > 0 && currentSelections.length === floors.length;

                                return (
                                    <FormItem>
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="text-lg font-semibold">Select Floor(s)</h3>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className={`text-xs font-medium rounded-full px-4 py-1 h-auto transition-all duration-300 border ${isAllSelected ? "bg-primary text-primary-foreground border-primary shadow-sm hover:bg-primary/90" : "bg-background text-foreground border-border hover:border-primary/50 hover:bg-primary/5 hover:text-primary"}`}
                                                onClick={isAllSelected ? deselectAll : selectAll}
                                            >
                                                <div className="flex items-center gap-1.5">
                                                    {isAllSelected ? (
                                                        <>
                                                            <CheckCheck className="h-3.5 w-3.5" />
                                                            <span>All Selected</span>
                                                        </>
                                                    ) : (
                                                        <span>Select All</span>
                                                    )}
                                                </div>
                                            </Button>
                                        </div>
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {floors.map((floor) => (
                                                <Button
                                                    key={floor.id}
                                                    type="button"
                                                    variant={currentSelections.includes(floor.id) ? "default" : "outline"}
                                                    size="sm"
                                                    onClick={() => toggleFloor(floor.id)}
                                                    className="transition-all duration-200"
                                                >
                                                    {floor.floor_name}
                                                </Button>
                                            ))}
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                );
                            }}
                        />
                    )}
                </div>
            )}
        </div>
    );
};
