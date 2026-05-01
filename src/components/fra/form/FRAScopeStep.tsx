import { useState, useEffect } from "react";
import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import { Loader2, Building2, Layers, Package } from "lucide-react";

export const FRAScopeStep = ({ form }: { form: UseFormReturn<any> }) => {
  const selectedCustomer = form.watch("customer");
  const selectedBuilding = form.watch("building");
  const selectedFloors = form.watch("floors") || [];
  const assetsScope = form.watch("assets_scope") || [];

  // Fetch Customers
  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: () => listCustomers({ ordering: "name" }),
  });

  // Fetch Buildings
  const { data: buildings, isLoading: buildingsLoading } = useQuery({
    queryKey: ["buildings", selectedCustomer],
    queryFn: () => listBuildings({ customer: selectedCustomer }),
    enabled: !!selectedCustomer,
  });

  // Fetch Floors
  const { data: floors, isLoading: floorsLoading } = useQuery({
    queryKey: ["floors", selectedBuilding],
    queryFn: () => listFloors({ building: selectedBuilding }),
    enabled: !!selectedBuilding,
  });

  // Fetch Assets
  const { data: assets, isLoading: assetsLoading } = useQuery({
    queryKey: ["assets", selectedBuilding, selectedFloors],
    queryFn: () => listAssets({ building: selectedBuilding, floor__in: selectedFloors.join(",") }),
    enabled: !!selectedBuilding && selectedFloors.length > 0,
  });

  // Update assets_scope when assets or selectedFloors change
  useEffect(() => {
    if (assets) {
      const currentAssetIds = assetsScope.map((a: any) => a.asset);
      const newAssets = assets
        .filter((a: any) => !currentAssetIds.includes(a.id))
        .map((a: any) => ({
          asset: a.id,
          status: "draft",
          due_date: form.getValues("due_date") || new Date().toISOString().split("T")[0],
        }));

      // Filter out assets that are no longer in the selected floors
      const filteredAssets = assetsScope.filter((as: any) => 
        assets.some((a: any) => a.id === as.asset)
      );

      if (newAssets.length > 0 || filteredAssets.length !== assetsScope.length) {
        form.setValue("assets_scope", [...filteredAssets, ...newAssets]);
      }
    } else {
      form.setValue("assets_scope", []);
    }
  }, [assets, selectedFloors]);

  const toggleFloor = (floorId: string) => {
    const current = [...selectedFloors];
    const index = current.indexOf(floorId);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(floorId);
    }
    form.setValue("floors", current);
  };

  const toggleAsset = (assetId: string) => {
    const current = [...assetsScope];
    const index = current.findIndex((a) => a.asset === assetId);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push({
        asset: assetId,
        status: "draft",
        due_date: form.getValues("due_date") || new Date().toISOString().split("T")[0],
      });
    }
    form.setValue("assets_scope", current);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="customer"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Customer *</FormLabel>
              <Select onValueChange={(val) => {
                field.onChange(val);
                form.setValue("building", "");
                form.setValue("floors", []);
                form.setValue("assets_scope", []);
              }} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Customer" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {customers?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="building"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Building *</FormLabel>
              <Select 
                onValueChange={(val) => {
                  field.onChange(val);
                  form.setValue("floors", []);
                  form.setValue("assets_scope", []);
                }} 
                value={field.value}
                disabled={!selectedCustomer || buildingsLoading}
              >
                <FormControl>
                  <SelectTrigger>
                    {buildingsLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <SelectValue placeholder="Select Building" />
                    )}
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {buildings?.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {selectedBuilding && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Layers className="h-4 w-4" /> Select Floors
            </Label>
            <Card className="p-0 overflow-hidden">
              <ScrollArea className="h-[200px] p-4">
                {floorsLoading ? (
                  <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                ) : (floors?.length || 0) === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No floors found</p>
                ) : (
                  <div className="space-y-3">
                    {floors?.map((floor) => (
                      <div key={floor.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={`floor-${floor.id}`}
                          checked={selectedFloors.includes(floor.id)}
                          onCheckedChange={() => toggleFloor(floor.id)}
                        />
                        <label 
                          htmlFor={`floor-${floor.id}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {floor.name}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </Card>
          </div>

          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Package className="h-4 w-4" /> Select Assets
            </Label>
            <Card className="p-0 overflow-hidden">
              <ScrollArea className="h-[200px] p-4">
                {assetsLoading ? (
                  <div className="flex justify-center py-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                ) : selectedFloors.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">Select a floor to view assets</p>
                ) : (assets?.length || 0) === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No assets found in selected floors</p>
                ) : (
                  <div className="space-y-3">
                    {assets?.map((asset) => (
                      <div key={asset.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={`asset-${asset.id}`}
                          checked={assetsScope.some((as: any) => as.asset === asset.id)}
                          onCheckedChange={() => toggleAsset(asset.id)}
                        />
                        <div className="grid gap-1.5 leading-none">
                          <label 
                            htmlFor={`asset-${asset.id}`}
                            className="text-sm font-medium leading-none"
                          >
                            {asset.asset_reference}
                          </label>
                          <p className="text-[11px] text-muted-foreground">
                            {asset.name} ({asset.floor_name})
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
