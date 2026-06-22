import { useState, useMemo, useCallback } from "react";
import { useParams } from "react-router-dom";
import { UseFormReturn } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { updateFRA } from "@/services/fra";
import { toast } from "sonner";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import {
  Loader2,
  Building2,
  Package,
  Settings2,
  Search,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Filter,
  X,
  ChevronsUpDown,
} from "lucide-react";

const PAGE_SIZE = 50;
const EMPTY_ARRAY: any[] = [];

// ─── Asset Drawer (Off-Canvas Workspace) ──────────────────────────────────────

interface AssetDrawerProps {
  open: boolean;
  onClose: () => void;
  buildingName: string;
  assets: any[];
  floors: any[];
  assetsLoading: boolean;
  selectedIds: Set<string>;
  onSave: (ids: Set<string>) => void;
  selectedFloors?: string[];
}

export const AssetDrawer = ({
  open,
  onClose,
  buildingName,
  assets,
  floors,
  assetsLoading,
  selectedIds,
  onSave,
  selectedFloors = [],
}: AssetDrawerProps) => {
  // Local draft state – only committed when "Save Selection" is clicked
  const [draftSelected, setDraftSelected] = useState<Set<string>>(
    () => new Set(selectedIds),
  );
  const [search, setSearch] = useState("");
  // Multi-select floor filter: empty = show all, otherwise OR-match
  const [selectedFloorFilters, setSelectedFloorFilters] = useState<string[]>(
    [],
  );
  const [page, setPage] = useState(1);

  // Sync draft when drawer opens with current selections
  const handleOpen = useCallback(() => {
    setDraftSelected(new Set(selectedIds));
    setSearch("");
    setSelectedFloorFilters([]);
    setPage(1);
  }, [selectedIds]);

  // Filtered & paginated asset rows (OR-based floor matching)
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return assets.filter((a) => {
      const matchesSearch =
        !q ||
        a.asset_reference?.toLowerCase().includes(q) ||
        a.name?.toLowerCase().includes(q);
      // The backend is now explicitly filtering assets by the selected floors via the `floor__in` query parameter,
      // so we don't need to double-filter them by `selectedFloors` here.

      // If no floors selected from dropdown filter → show all; else asset must match ANY selected floor
      const matchesFloorFilter =
        selectedFloorFilters.length === 0 ||
        selectedFloorFilters.includes(a.floor);

      return matchesSearch && matchesFloorFilter;
    });
  }, [assets, search, selectedFloorFilters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Selection helpers
  const allOnPageSelected =
    paginated.length > 0 && paginated.every((a) => draftSelected.has(a.id));
  const someOnPageSelected =
    !allOnPageSelected && paginated.some((a) => draftSelected.has(a.id));

  const toggleMasterPage = () => {
    setDraftSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        paginated.forEach((a) => next.delete(a.id));
      } else {
        paginated.forEach((a) => next.add(a.id));
      }
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setDraftSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = () => {
    onSave(draftSelected);
    onClose();
  };

  const handleCancel = () => {
    setDraftSelected(new Set(selectedIds)); // revert to last saved
    onClose();
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!v) handleCancel();
        else handleOpen();
      }}
    >
      <SheetContent
        side="right"
        className="!w-[50vw] !max-w-[50vw] flex flex-col p-0 gap-0"
      >
        {/* ── Header ── */}
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-full">
                <Package className="h-4 w-4 text-primary" />
              </div>
              <div>
                <SheetTitle className="text-base">
                  Select Assets for{" "}
                  <span className="text-primary">{buildingName}</span>
                </SheetTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {draftSelected.size} asset
                  {draftSelected.size !== 1 ? "s" : ""} selected
                </p>
              </div>
            </div>
          </div>
        </SheetHeader>

        {/* ── Control Bar ── */}
        <div className="px-6 py-3 border-b bg-muted/30 shrink-0 space-y-2">
          {/* Row 1: Search + Multi-select Floor Filter + selection badge */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by Asset ID or Name..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-9"
              />
            </div>

            {/* Multi-select Floor Popover - Commented out for now as requested */}
            {/*
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-2 min-w-[140px] justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Filter className="h-3.5 w-3.5" />
                    {selectedFloorFilters.length === 0
                      ? "All Floors"
                      : `${selectedFloorFilters.length} Floor${selectedFloorFilters.length > 1 ? "s" : ""}`}
                  </span>
                  <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[220px] p-2" align="start">
                <div className="space-y-1">
                  {selectedFloorFilters.length > 0 && (
                    <button
                      className="w-full text-left text-xs text-muted-foreground hover:text-foreground px-2 py-1.5 rounded hover:bg-muted transition-colors"
                      onClick={() => { setSelectedFloorFilters([]); setPage(1); }}
                    >
                      Clear all filters
                    </button>
                  )}
                  {floors.length === 0 ? (
                    <p className="text-xs text-muted-foreground px-2 py-2">No floors available</p>
                  ) : (
                    floors.map((f) => {
                      const isChecked = selectedFloorFilters.includes(f.id);
                      return (
                        <label
                          key={f.id}
                          className="flex items-center gap-2.5 px-2 py-1.5 rounded cursor-pointer hover:bg-muted transition-colors"
                        >
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={(checked) => {
                              setSelectedFloorFilters((prev) =>
                                checked
                                  ? [...prev, f.id]
                                  : prev.filter((id) => id !== f.id)
                              );
                              setPage(1);
                            }}
                          />
                          <span className="text-sm">{f.name}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              </PopoverContent>
            </Popover>
            */}

            {draftSelected.size > 0 && (
              <Badge variant="secondary" className="px-3 py-1">
                <CheckSquare className="h-3 w-3 mr-1.5" />
                {draftSelected.size} selected
              </Badge>
            )}
          </div>

          {/* Row 2: Dismissible floor filter chips - Commented out for now */}
          {/*
          {selectedFloorFilters.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedFloorFilters.map((floorId) => {
                const floor = floors.find((f) => f.id === floorId);
                return (
                  <span
                    key={floorId}
                    className="inline-flex items-center gap-1 bg-primary/10 text-primary border border-primary/20 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  >
                    {floor?.name || floorId}
                    <button
                      type="button"
                      className="ml-0.5 rounded-full hover:bg-primary/20 transition-colors p-0.5"
                      onClick={() => {
                        setSelectedFloorFilters((prev) =>
                          prev.filter((id) => id !== floorId)
                        );
                        setPage(1);
                      }}
                      aria-label={`Remove ${floor?.name} filter`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
                onClick={() => { setSelectedFloorFilters([]); setPage(1); }}
              >
                Clear all
              </button>
            </div>
          )}
          */}
        </div>

        {/* ── Data Grid ── */}
        <div className="flex-1 overflow-y-auto">
          {assetsLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-6">
              <Package className="h-12 w-12 text-muted-foreground/40" />
              <p className="text-muted-foreground font-medium">
                No assets found
              </p>
              <p className="text-xs text-muted-foreground">
                This building doesn't have any assets yet.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-6">
              <Search className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-muted-foreground font-medium">
                No results match your filters
              </p>
              <p className="text-xs text-muted-foreground">
                Try adjusting your search or floor filter.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10 shadow-sm">
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={allOnPageSelected}
                      ref={(el) => {
                        if (el) (el as any).indeterminate = someOnPageSelected;
                      }}
                      onCheckedChange={toggleMasterPage}
                      aria-label="Select all on page"
                    />
                  </TableHead>
                  <TableHead className="font-semibold">Asset ID</TableHead>
                  <TableHead className="font-semibold">Floor</TableHead>
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map((asset) => {
                  const isSelected = draftSelected.has(asset.id);
                  return (
                    <TableRow
                      key={asset.id}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-primary/5 hover:bg-primary/10"
                          : "hover:bg-muted/50"
                      }`}
                      onClick={() => toggleOne(asset.id)}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleOne(asset.id)}
                          aria-label={`Select ${asset.asset_reference}`}
                        />
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-sm font-medium">
                          {asset.asset_reference}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="text-xs font-normal"
                        >
                          {asset.floor_name || "—"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground capitalize">
                        {asset.asset_type?.replace(/_/g, " ") || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            asset.compliance_status === "compliant"
                              ? "default"
                              : asset.compliance_status === "non_compliant"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-xs capitalize"
                        >
                          {asset.compliance_status?.replace(/_/g, " ") || "—"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t bg-muted/20 shrink-0 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
              assets
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Sticky Footer ── */}
        <div className="px-6 py-4 border-t bg-background shrink-0 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              {draftSelected.size}
            </span>{" "}
            asset{draftSelected.size !== 1 ? "s" : ""} selected
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save Selection</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

// ─── Main Scope Step ───────────────────────────────────────────────────────────
export const FRAScopeStep = ({
  form,
  onAutoSave,
}: {
  form: UseFormReturn<any>;
  onAutoSave?: (data: any) => Promise<void>;
}) => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isEditing = !!id;

  const saveMutation = useMutation({
    mutationFn: (newScope: any[]) => updateFRA(id!, { assets_scope: newScope }),
    onSuccess: () => {
      toast.success("Asset selection saved successfully");
      queryClient.invalidateQueries({ queryKey: ["fra", id] });
    },
    onError: (error: any) => {
      toast.error(`Failed to save selection: ${error.message}`);
    },
  });

  const selectedCustomer = form.watch("customer");
  const selectedBuilding = form.watch("building");
  const selectedFloors = form.watch("floors") ?? EMPTY_ARRAY;
  const assetsScope = form.watch("assets_scope") ?? EMPTY_ARRAY;

  // Derive the Set of selected IDs from the form state
  const selectedAssetIds = useMemo(
    () => new Set<string>(assetsScope.map((a: any) => a.asset)),
    [assetsScope],
  );

  // ── API Queries ──
  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: () => listCustomers({ ordering: "name" }),
  });

  const { data: buildings, isLoading: buildingsLoading } = useQuery({
    queryKey: ["buildings", selectedCustomer],
    queryFn: () => listBuildings({ customer: selectedCustomer }),
    enabled: !!selectedCustomer,
  });

  const { data: floors = [] } = useQuery({
    queryKey: ["floors", selectedBuilding],
    queryFn: () => listFloors({ building: selectedBuilding }),
    enabled: !!selectedBuilding,
  });

  const { data: assets = [], isLoading: assetsLoading } = useQuery({
    queryKey: ["assets", selectedBuilding, selectedFloors],
    queryFn: () =>
      listAssets({
        building: selectedBuilding,
        ...(selectedFloors.length > 0
          ? { floor__in: selectedFloors.join(",") }
          : {}),
      }),
    enabled: !!selectedBuilding,
  });

  const selectedBuildingObj = buildings?.find((b) => b.id === selectedBuilding);
  const selectedFloorObjs = useMemo(() => {
    if (!selectedFloors || selectedFloors.length === 0) return [];
    return floors.filter((f) => selectedFloors.includes(f.id));
  }, [floors, selectedFloors]);

  // ── Save handler: convert Set → assets_scope array ──
  const handleSaveSelection = async (ids: Set<string>) => {
    const dueDate =
      form.getValues("due_date") || new Date().toISOString().split("T")[0];
    const newScope = Array.from(ids).map((assetId) => ({
      asset: assetId,
      status: "draft",
      due_date: dueDate,
    }));

    // Update local form state
    form.setValue("assets_scope", newScope, { shouldValidate: true });
    // Also persist selected floors based on selected assets (used in Step 3 summary table)
    const derivedFloors = Array.from(ids)
      .map((assetId) => assets.find((a: any) => a.id === assetId)?.floor)
      .filter(Boolean) as string[];
    const uniqueFloors = Array.from(new Set(derivedFloors));
    form.setValue("floors", uniqueFloors, { shouldValidate: false });

    // Persist to backend immediately (Auto-save)
    if (onAutoSave) {
      await onAutoSave(form.getValues());
    } else if (isEditing) {
      await saveMutation.mutateAsync(newScope);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Customer & Building Dropdowns ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="customer"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Customer *</FormLabel>
              <Select
                onValueChange={(val) => {
                  field.onChange(val);
                  form.setValue("building", "");
                  form.setValue("floors", []);
                  form.setValue("assets_scope", []);
                }}
                value={field.value}
              >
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

      {/* ── Floors Multi-Select (optional) ── */}
      {selectedBuilding && (
        <FormField
          control={form.control}
          name="floors"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Floors</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between h-10 px-3 font-normal"
                    disabled={floors.length === 0}
                  >
                    <span className="flex items-center gap-2">
                      <Filter className="h-4 w-4 text-muted-foreground" />
                      {(field.value?.length || 0) === 0
                        ? "All Floors"
                        : `${field.value.length} floor${field.value.length > 1 ? "s" : ""} selected`}
                    </span>
                    <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[320px] p-2" align="start">
                  <div className="space-y-1">
                    {(field.value?.length || 0) > 0 && (
                      <button
                        type="button"
                        className="w-full text-left text-xs text-muted-foreground hover:text-foreground px-2 py-1.5 rounded hover:bg-muted transition-colors"
                        onClick={() => field.onChange([])}
                      >
                        Clear selected floors
                      </button>
                    )}

                    {floors.length === 0 ? (
                      <p className="text-xs text-muted-foreground px-2 py-2">
                        No floors available for this building
                      </p>
                    ) : (
                      floors.map((f) => {
                        const isChecked = (field.value || []).includes(f.id);
                        return (
                          <label
                            key={f.id}
                            className="flex items-center gap-2.5 px-2 py-1.5 rounded cursor-pointer hover:bg-muted transition-colors"
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                const next = checked
                                  ? [...current, f.id]
                                  : current.filter((id: string) => id !== f.id);
                                field.onChange(next);
                              }}
                            />
                            <span className="text-sm">{f.floor_name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </PopoverContent>
              </Popover>
              <p className="text-[11px] text-muted-foreground mt-1">
                Optional: used for assignment step visibility and reporting.
              </p>

              {selectedFloorObjs.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {selectedFloorObjs.map((f) => (
                    <span
                      key={f.id}
                      className="inline-flex items-center gap-1 bg-primary/10 text-primary border border-primary/20 rounded-full px-2.5 py-0.5 text-xs font-medium"
                    >
                      {f.floor_name}
                      <button
                        type="button"
                        className="ml-0.5 rounded-full hover:bg-primary/20 transition-colors p-0.5"
                        onClick={() =>
                          field.onChange(
                            (field.value || []).filter(
                              (id: string) => id !== f.id,
                            ),
                          )
                        }
                        aria-label={`Remove ${f.floor_name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
                    onClick={() => field.onChange([])}
                  >
                    Clear all
                  </button>
                </div>
              )}

              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {/* ── Asset Selection Summary Card ── */}
      {selectedBuilding && (
        <Card className="border border-border">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-muted rounded-full p-2.5 shrink-0">
                  <Package className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Building details
                  </p>
                  {selectedAssetIds.size === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No assets selected yet. Click "Manage Assets" to begin.
                    </p>
                  ) : (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-2xl font-bold text-primary">
                        {selectedAssetIds.size}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        asset{selectedAssetIds.size !== 1 ? "s" : ""} selected
                        {assets.length > 0 && (
                          <span className="ml-1 text-muted-foreground/60">
                            / {assets.length} total
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <Button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="shrink-0 gap-2"
                variant={selectedAssetIds.size === 0 ? "default" : "outline"}
              >
                <Settings2 className="h-4 w-4" />
                Manage Assets
              </Button>
            </div>

            {/* Selected asset pills preview */}
            {selectedAssetIds.size > 0 && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground mb-2">
                  Selected assets preview:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {assets
                    .filter((a) => selectedAssetIds.has(a.id))
                    .slice(0, 10)
                    .map((a) => (
                      <Badge
                        key={a.id}
                        variant="secondary"
                        className="text-xs font-mono"
                      >
                        {a.asset_reference}
                      </Badge>
                    ))}
                  {selectedAssetIds.size > 10 && (
                    <Badge variant="outline" className="text-xs">
                      +{selectedAssetIds.size - 10} more
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Validation error message for assets_scope */}
      <FormField
        control={form.control}
        name="assets_scope"
        render={() => (
          <FormItem className="hidden">
            <FormMessage />
          </FormItem>
        )}
      />
      {form.formState.errors.assets_scope && (
        <p className="text-sm font-medium text-destructive -mt-4">
          {(form.formState.errors.assets_scope as any)?.message ||
            "Please select at least one asset"}
        </p>
      )}

      {/* ── The Drawer ── */}
      <AssetDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        buildingName={selectedBuildingObj?.name || "Building"}
        assets={assets}
        floors={floors}
        assetsLoading={assetsLoading || saveMutation.isPending}
        selectedIds={selectedAssetIds}
        onSave={handleSaveSelection}
        selectedFloors={selectedFloors}
      />
    </div>
  );
};
