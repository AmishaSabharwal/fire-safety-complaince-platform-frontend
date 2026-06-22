import { Fragment, useMemo, useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import {
  addDays,
  format,
  startOfWeek,
  subWeeks,
  addWeeks,
  isSameDay,
  startOfMonth,
  endOfMonth,
  endOfWeek,
  eachDayOfInterval,
  subMonths,
  addMonths,
} from "date-fns";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Calendar } from "@/components/ui/calendar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listUsers } from "@/services/users";
import { listSiteVisits } from "@/services/teams";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import { listFloors } from "@/services/floors";
import { listAssets } from "@/services/assets";
import { listBuildingSurveys } from "@/services/surveys";
import { listFRAs } from "@/services/fra";
import {
  Loader2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  ChevronsUpDown,
  Calendar as CalendarIcon,
  ClipboardCheck,
  Layout,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EMPTY_ARRAY: any[] = [];

export const FRAAssignmentsStep = ({ form }: { form: UseFormReturn<any> }) => {
  const selectedCustomer = form?.watch("customer");
  const selectedBuilding = form?.watch("building");
  const selectedFloorIds = form?.watch("floors") ?? EMPTY_ARRAY;
  const assetsScope = form?.watch("assets_scope") ?? EMPTY_ARRAY;

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["users", "surveyor"],
    queryFn: () => listUsers({ role: "surveyor" }),
  });

  // Calendar State
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<"week" | "month">("week");

  // Calculate calendar grid days based on viewMode
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);

  const weekStart = startOfWeek(
    viewMode === "month" ? monthStart : currentDate,
    { weekStartsOn: 0 },
  ); // Sunday
  const calendarEnd =
    viewMode === "month"
      ? endOfWeek(monthEnd, { weekStartsOn: 0 })
      : addDays(weekStart, 6);

  const calendarDays = eachDayOfInterval({
    start: weekStart,
    end: calendarEnd,
  });

  const handlePrev = () =>
    setCurrentDate((prev) =>
      viewMode === "month" ? subMonths(prev, 1) : subWeeks(prev, 1),
    );
  const handleNext = () =>
    setCurrentDate((prev) =>
      viewMode === "month" ? addMonths(prev, 1) : addWeeks(prev, 1),
    );
  const handleToday = () => setCurrentDate(new Date());

  const selectedSurveyor = form?.watch("surveyor");
  const [openFloors, setOpenFloors] = useState<Set<string>>(new Set());

  // Fetch customer/building/floors for the Selected Floors table (Step 1 data)
  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: () => listCustomers({ ordering: "name" }),
  });

  const { data: buildings } = useQuery({
    queryKey: ["buildings", selectedCustomer],
    queryFn: () => listBuildings({ customer: selectedCustomer }),
    enabled: !!selectedCustomer,
  });

  const { data: floors = [] } = useQuery({
    queryKey: ["floors", selectedBuilding],
    queryFn: () => listFloors({ building: selectedBuilding }),
    enabled: !!selectedBuilding,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["assets", selectedBuilding],
    queryFn: () => listAssets({ building: selectedBuilding }),
    enabled: !!selectedBuilding,
  });

  const selectedCustomerObj = customers?.find(
    (c: any) => c.id === selectedCustomer,
  );
  const selectedBuildingObj = buildings?.find(
    (b: any) => b.id === selectedBuilding,
  );

  const selectedAssetIds = useMemo(() => {
    return new Set<string>(assetsScope.map((s: any) => String(s?.asset)));
  }, [assetsScope]);

  const selectedAssetsFromQuery = useMemo(() => {
    if (!assets || assets.length === 0 || selectedAssetIds.size === 0)
      return [];
    return assets.filter((a: any) => selectedAssetIds.has(String(a?.id)));
  }, [assets, selectedAssetIds]);

  const selectedAssetsFromScope = useMemo(() => {
    return assetsScope.map((s: any) => s?.asset_details).filter(Boolean);
  }, [assetsScope]);

  const selectedAssets =
    selectedAssetsFromQuery.length > 0
      ? selectedAssetsFromQuery
      : selectedAssetsFromScope;

  const floorGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        floor_id: string;
        floor_name: string;
        customer_name?: string;
        building_name?: string;
        assets: any[];
      }
    >();
    for (const a of selectedAssets) {
      const floorId = a?.floor;
      if (!floorId) continue;
      if (!map.has(floorId)) {
        map.set(floorId, {
          floor_id: floorId,
          floor_name:
            a?.floor_name ||
            floors.find((f: any) => f?.id === floorId)?.floor_name ||
            "—",
          customer_name: a?.customer_name || selectedCustomerObj?.name,
          building_name: a?.building_name || selectedBuildingObj?.name,
          assets: [],
        });
      }
      map.get(floorId)!.assets.push(a);
    }

    let groups = Array.from(map.values());
    if (selectedFloorIds.length > 0) {
      const allowed = new Set(selectedFloorIds.map((id: any) => String(id)));
      groups = groups.filter((g) => allowed.has(String(g?.floor_id)));
    }
    groups.sort((g1, g2) =>
      (g1.floor_name || "").localeCompare(g2.floor_name || ""),
    );
    return groups;
  }, [
    selectedAssets,
    floors,
    selectedFloorIds,
    selectedCustomerObj,
    selectedBuildingObj,
  ]);

  // Fetch Schedule (Site Visits) for the selected surveyor
  const { data: siteVisits, isLoading: visitsLoading } = useQuery({
    queryKey: [
      "site-visits",
      viewMode,
      format(weekStart, "yyyy-MM-dd"),
      selectedSurveyor,
    ],
    queryFn: async () => {
      const params: Record<string, any> = {
        date_from: format(weekStart, "yyyy-MM-dd"),
        date_to: format(calendarEnd, "yyyy-MM-dd"),
      };
      if (selectedSurveyor) params.user = selectedSurveyor;
      return await listSiteVisits(params);
    },
    enabled: true,
  });

  // Fetch Building Surveys for the selected surveyor
  const { data: surveysList } = useQuery({
    queryKey: ["surveyor-surveys", selectedSurveyor],
    queryFn: () => listBuildingSurveys({ surveyor_id: selectedSurveyor }),
    enabled: !!selectedSurveyor,
  });

  // Fetch FRAs (Projects) for the selected surveyor
  const { data: frasList } = useQuery({
    queryKey: ["surveyor-fras", selectedSurveyor],
    queryFn: () => listFRAs({ surveyor: selectedSurveyor }),
    enabled: !!selectedSurveyor,
  });

  // Consolidate all events for the calendar
  const calendarEvents = useMemo(() => {
    const events: any[] = [];

    // Add Site Visits
    siteVisits?.forEach((v) => {
      events.push({
        id: `visit-${v.id}`,
        type: "Visit",
        title: v.visit_type || "Site Visit",
        date: v.scheduled_date || (v as any).visit_date,
        building: v.building_name,
        color: "bg-blue-100 text-blue-700 border-blue-200",
        icon: CalendarIcon,
      });
    });

    // Add Surveys
    surveysList?.forEach((s) => {
      if (s?.survey_date) {
        events.push({
          id: `survey-${s?.id}`,
          type: "Survey",
          title: "Building Survey",
          date: s?.survey_date,
          building: s?.building_name,
          color: "bg-emerald-100 text-emerald-700 border-emerald-200",
          icon: ClipboardCheck,
        });
      }
    });

    // Add FRAs
    frasList?.forEach((f) => {
      // Use survey_date or due_date
      const date = f?.survey_date || f?.due_date;
      if (date) {
        events.push({
          id: `fra-${f?.id}`,
          type: "Project",
          title: "Project Assessment",
          date: date,
          building: f?.building_name,
          color: "bg-purple-100 text-purple-700 border-purple-200",
          icon: Layout,
        });
      }
    });

    return events;
  }, [siteVisits, surveysList, frasList]);

  const [openUserPopover, setOpenUserPopover] = useState(false);
  const [openDatePopover, setOpenDatePopover] = useState(false);

  if (usersLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading surveyors...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-card p-6 rounded-xl border shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <FormField
            control={form?.control}
            name="surveyor"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="text-sm font-semibold mb-1">
                  Surveyor *
                </FormLabel>
                <Popover
                  open={openUserPopover}
                  onOpenChange={setOpenUserPopover}
                >
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        role="combobox"
                        className={cn(
                          "w-full justify-between h-10 px-3 font-normal",
                          !field?.value && "text-muted-foreground",
                        )}
                      >
                        {field?.value
                          ? users?.find((user) => user?.id === field?.value)
                              ?.full_name ||
                            users?.find((user) => user?.id === field?.value)
                              ?.email
                          : "Select Surveyor"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                    <Command>
                      <CommandInput placeholder="Search surveyor..." />
                      <CommandList>
                        <CommandEmpty>No surveyor found.</CommandEmpty>
                        <CommandGroup>
                          {users?.map((user) => (
                            <CommandItem
                              key={user?.id}
                              value={user?.id}
                              onSelect={() => {
                                form?.setValue("surveyor", user?.id);
                                setOpenUserPopover(false);
                                form?.clearErrors("surveyor");
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  user?.id === field?.value
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {user?.full_name || user?.email}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form?.control}
            name="survey_date"
            render={({ field }) => (
              <FormItem className="flex flex-col gap-2">
                <FormLabel className="text-sm font-semibold">
                  Survey Date *
                </FormLabel>
                <Popover
                  open={openDatePopover}
                  onOpenChange={setOpenDatePopover}
                >
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full flex items-center text-left font-normal h-10 px-3",
                          !field?.value && "text-muted-foreground",
                        )}
                      >
                        {field?.value
                          ? format(new Date(field?.value), "dd-MM-yyyy")
                          : "Select survey date"}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={
                        field?.value ? new Date(field?.value) : undefined
                      }
                      onSelect={(date) => {
                        field?.onChange(date?.toISOString());
                        setOpenDatePopover(false);
                      }}
                      disabled={(date) =>
                        date < new Date(new Date().setHours(0, 0, 0, 0))
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Selected Floors (from Step 1) */}
      <div className="bg-card p-6 rounded-xl border shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-semibold">Selected Floors</h3>
            <p className="text-xs text-muted-foreground">
              Customer / Building / Floors chosen in Step 1
            </p>
          </div>
        </div>

        {floorGroups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No floors selected.</p>
        ) : (
          <div className="border rounded-lg overflow-hidden max-h-[240px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead>Customer name</TableHead>
                  <TableHead>Building name</TableHead>
                  <TableHead>Floor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {floorGroups.map((g) => {
                  const isOpen = openFloors.has(String(g?.floor_id));
                  return (
                    <Fragment key={g?.floor_id}>
                      <TableRow>
                        <TableCell className="font-medium">
                          {g?.customer_name || "—"}
                        </TableCell>
                        <TableCell className="font-medium">
                          {g?.building_name || "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-between gap-2">
                            <span>{g?.floor_name || "—"}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 transition-transform"
                              aria-label={`Toggle assets for ${g?.floor_name || "floor"}`}
                              onClick={() =>
                                setOpenFloors((prev) => {
                                  const next = new Set(prev);
                                  const key = String(g?.floor_id);
                                  if (next.has(key)) next.delete(key);
                                  else next.add(key);
                                  return next;
                                })
                              }
                            >
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 transition-transform",
                                  isOpen && "rotate-180",
                                )}
                              />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {isOpen && (
                        <TableRow className="bg-muted/20">
                          <TableCell colSpan={3} className="py-3">
                            <div className="text-xs text-muted-foreground mb-2">
                              Selected assets
                            </div>
                            {g?.assets.length === 0 ? (
                              <div className="text-sm text-muted-foreground">
                                No assets for this floor.
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {g?.assets.map((a: any) => (
                                  <span
                                    key={a?.id || a?.asset}
                                    className="inline-flex items-center rounded-md border bg-background px-2 py-1 text-xs font-mono"
                                  >
                                    {a?.asset_reference || a?.name || a?.id}
                                  </span>
                                ))}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Calendar Area */}
      <div className="pt-6 mt-6 border-t space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold">Availability Viewer</h3>
            <p className="text-xs text-muted-foreground">
              {viewMode === "month"
                ? format(currentDate, "MMMM yyyy")
                : `${format(weekStart, "d MMM")} - ${format(calendarEnd, "d MMM yyyy")}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-muted rounded-md p-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleToday}
                className="h-7 text-xs bg-background shadow-sm"
              >
                today
              </Button>
              <Button
                type="button"
                variant={viewMode === "week" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("week")}
                className={cn(
                  "h-7 text-xs",
                  viewMode === "week" ? "shadow-sm" : "",
                )}
              >
                week
              </Button>
              <Button
                type="button"
                variant={viewMode === "month" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("month")}
                className={cn(
                  "h-7 text-xs",
                  viewMode === "month" ? "shadow-sm" : "",
                )}
              >
                month
              </Button>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handlePrev}
                className="h-8 w-8"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleNext}
                className="h-8 w-8"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* ── WEEK VIEW ── */}
        {viewMode === "week" && (
          <div className="grid grid-cols-7 border rounded-xl bg-card overflow-hidden shadow-sm">
            {calendarDays?.map((day, i) => {
              const isToday = isSameDay(day, new Date());
              const dayVisits =
                siteVisits?.filter((v) =>
                  isSameDay(
                    new Date(v.scheduled_date || (v as any).visit_date),
                    day,
                  ),
                ) || [];

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "min-h-[400px] p-2 flex flex-col transition-colors hover:bg-muted/50",
                    i < 6 && "border-r",
                    (i === 0 || i === 6) && "bg-muted/30",
                  )}
                >
                  <div className="text-center pb-2">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      {format(day, "EEE")}
                    </span>
                    <div
                      className={cn(
                        "text-sm font-bold mt-1 w-8 h-8 flex items-center justify-center mx-auto rounded-full",
                        isToday ? "bg-foreground text-background" : "",
                      )}
                    >
                      {format(day, "d")}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-1.5 no-scrollbar mt-1">
                    {calendarEvents
                      .filter((e) => isSameDay(new Date(e.date), day))
                      .map((event) => (
                        <div
                          key={event?.id}
                          className={cn(
                            "p-2 rounded-md border text-xs shadow-sm",
                            event?.color,
                          )}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <event.icon className="h-3 w-3" />
                            <span className="font-bold uppercase text-[9px] tracking-wider">
                              {event?.type}
                            </span>
                          </div>
                          <div className="font-semibold truncate">
                            {event?.title}
                          </div>
                          <div className="opacity-80 mt-0.5 truncate text-[10px]">
                            {event?.building || "Location Attached"}
                          </div>
                        </div>
                      ))}
                    {visitsLoading && i === 0 && (
                      <div className="flex justify-center p-4">
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── MONTH VIEW ── */}
        {viewMode === "month" && (
          <div className="border rounded-xl bg-card overflow-hidden shadow-sm">
            <div className="grid grid-cols-7 border-b bg-muted/20">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="text-center py-2">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {d}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {calendarDays?.map((day, i) => {
                const isToday = isSameDay(day, new Date());
                const isCurrentMonth = isSameDay(
                  startOfMonth(day),
                  startOfMonth(currentDate),
                );

                return (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      "min-h-[100px] p-1.5 flex flex-col transition-colors hover:bg-muted/50 border-b border-r",
                      (i + 1) % 7 === 0 && "border-r-0",
                      !isCurrentMonth && "bg-muted/30 opacity-60",
                    )}
                  >
                    <div
                      className={cn(
                        "w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium mb-1",
                        isToday ? "bg-foreground text-background" : "",
                      )}
                    >
                      {format(day, "d")}
                    </div>
                    {calendarEvents
                      .filter((e) => isSameDay(new Date(e.date), day))
                      .slice(0, 3)
                      .map((event) => (
                        <div
                          key={event?.id}
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[9px] font-medium truncate mb-0.5 border",
                            event?.color,
                          )}
                        >
                          {event?.type === "Visit" ? event?.title : event?.type}
                        </div>
                      ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
