import { useEffect, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { listParts, type Part } from "@/services/parts";
import { api, extractResults } from "@/lib/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, Plus, Search, Package } from "lucide-react";
import { PartDialog } from "@/components/parts/PartDialog";
import { useAuth } from "@/hooks/useAuth";
import {
  SortableTableHead,
  useSort,
} from "@/components/ui/sortable-table-head";

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "door_closer", label: "Door Closer" },
  { value: "hinge", label: "Hinge" },
  { value: "seal", label: "Seal" },
  { value: "glass_panel", label: "Glass Panel" },
  { value: "frame", label: "Frame" },
  { value: "ironmongery", label: "Ironmongery" },
  { value: "other", label: "Other" },
];

const STATUSES = [
  { value: "all", label: "All Statuses" },
  { value: "active", label: "Active" },
  { value: "discontinued", label: "Discontinued" },
  { value: "superseded", label: "Superseded" },
];

const statusBadgeVariant = (status: string) => {
  const map: Record<string, "default" | "secondary" | "destructive"> = {
    active: "default",
    discontinued: "destructive",
    superseded: "secondary",
  };
  return map[status] || "secondary";
};

const CATEGORY_ICONS: Record<string, string> = {
  door_closer: "🔧",
  hinge: "📎",
  seal: "🔒",
  glass_panel: "🪟",
  frame: "🚪",
  ironmongery: "⚙️",
  other: "📦",
};

type PartLibraryTypeFilter = "all" | "assemblies" | "components";

type PartThumbnailRow = {
  part_id?: string | null;
  part?: string | null;
  image_url?: string | null;
};

type PartComponentCountRow = {
  parent_part_id?: string | null;
  parent_part?: string | null;
};

const PartsLibrary = () => {
  const navigate = useNavigate();
  const { canCreate } = useAuth();
  const canAddParts = canCreate("materials_components");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<PartLibraryTypeFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const { sortColumn, sortDirection, handleSort } = useSort("part_name", "asc");

  const {
    data: parts,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["parts-library"],
    queryFn: () => listParts(),
    staleTime: 0, // the function will be executed with the latest data
  });

  // Fetch first image per part for thumbnails
  const { data: partImages } = useQuery({
    queryKey: ["part-thumbnails"],
    queryFn: async () => {
      const res = await api.get<{
        data?: PartThumbnailRow[];
        results?: PartThumbnailRow[];
      }>("/api/parts/images/");
      const items = extractResults<PartThumbnailRow>(res);
      const map: Record<string, string> = {};
      items.forEach((r) => {
        const partId = r.part_id || r.part;
        if (partId && r.image_url && !map[partId]) map[partId] = r.image_url;
      });
      return map;
    },
  });

  const { data: childCounts } = useQuery({
    queryKey: ["part-components-counts"],
    queryFn: async () => {
      const res = await api.get<{
        data?: PartComponentCountRow[];
        results?: PartComponentCountRow[];
      }>("/api/parts/components/");
      const items = extractResults<PartComponentCountRow>(res);
      const counts: Record<string, number> = {};
      items.forEach((r) => {
        const parentId = r.parent_part_id || r.parent_part;
        if (parentId) counts[parentId] = (counts[parentId] || 0) + 1;
      });
      return counts;
    },
  });

  const sortedFiltered = useMemo(() => {
    const filtered = (parts || []).filter((p) => {
      const matchesSearch =
        !search ||
        p.part_name.toLowerCase().includes(search.toLowerCase()) ||
        (p.part_number || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.manufacturer || "").toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        categoryFilter === "all" || p.category === categoryFilter;
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const matchesType =
        typeFilter === "all" ||
        (typeFilter === "assemblies" && p.is_assembly) ||
        (typeFilter === "components" && !p.is_assembly);
      return matchesSearch && matchesCategory && matchesStatus && matchesType;
    });

    return [...filtered].sort((a, b) => {
      const column = sortColumn as keyof Part;
      const aVal = (a[column] || "").toString().toLowerCase();
      const bVal = (b[column] || "").toString().toLowerCase();
      const cmp = aVal.localeCompare(bVal);
      return sortDirection === "asc" ? cmp : -cmp;
    });
  }, [
    parts,
    search,
    categoryFilter,
    statusFilter,
    typeFilter,
    sortColumn,
    sortDirection,
  ]);

  // We track filter changes via deps — reset page whenever sortedFiltered length changes
  useEffect(() => {
    setPage(0);
  }, [search, categoryFilter, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(sortedFiltered.length / pageSize));
  const paginatedItems = sortedFiltered.slice(
    page * pageSize,
    (page + 1) * pageSize,
  );
  const PAGE_SIZES = [10, 25, 50, 100];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Materials & Components</h1>
            <p className="text-muted-foreground">
              Centralized catalog of installable materials, components, and
              specifications
            </p>
          </div>
          {canAddParts && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Add Part
            </Button>
          )}
        </div>

        <Tabs
          value={typeFilter}
          onValueChange={(v) => setTypeFilter(v as PartLibraryTypeFilter)}
        >
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="assemblies">Assemblies</TabsTrigger>
            <TabsTrigger value="components">Components</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search parts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : sortedFiltered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No parts found</p>
          </div>
        ) : (
          <>
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableTableHead
                      column="part_name"
                      label="Part Name"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableTableHead
                      column="is_assembly"
                      label="Type"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableTableHead
                      column="part_number"
                      label="Part Number"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableTableHead
                      column="category"
                      label="Category"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableTableHead
                      column="manufacturer"
                      label="Manufacturer"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableTableHead
                      column="current_version"
                      label="Version"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableTableHead
                      column="status"
                      label="Status"
                      sortColumn={sortColumn}
                      sortDirection={sortDirection}
                      onSort={handleSort}
                    />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedItems.map((part) => {
                    const thumb = partImages?.[part.id];
                    return (
                      <TableRow
                        key={part.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => navigate(`/parts/${part.id}`)}
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2.5">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                className="h-8 w-8 rounded object-cover flex-shrink-0"
                              />
                            ) : (
                              <span className="h-8 w-8 rounded bg-muted flex items-center justify-center text-sm flex-shrink-0">
                                {CATEGORY_ICONS[part.category] || "📦"}
                              </span>
                            )}
                            <span>
                              {part.part_name}
                              {part.is_assembly && (
                                <Badge
                                  variant="outline"
                                  className="ml-2 text-xs"
                                >
                                  {childCounts?.[part.id] || 0} parts
                                </Badge>
                              )}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {part.is_assembly ? (
                            <Badge variant="secondary">Assembly</Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">
                              Component
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {part.part_number || "—"}
                        </TableCell>
                        <TableCell className="capitalize">
                          {(part.category || "other").replace("_", " ")}
                        </TableCell>
                        <TableCell>{part.manufacturer || "—"}</TableCell>
                        <TableCell>{part.current_version || "—"}</TableCell>
                        <TableCell>
                          <Badge
                            variant={statusBadgeVariant(part.status)}
                            className="capitalize"
                          >
                            {part.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Rows per page</span>
                <Select
                  value={pageSize.toString()}
                  onValueChange={(v) => {
                    setPageSize(Number(v));
                    setPage(0);
                  }}
                >
                  <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((s) => (
                      <SelectItem key={s} value={s.toString()}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                  {page * pageSize + 1}
                  {"\u2013"}
                  {Math.min(
                    (page + 1) * pageSize,
                    sortedFiltered.length,
                  )} of {sortedFiltered.length}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <PartDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={() => {
          refetch();
          setDialogOpen(false);
        }}
      />
    </AppLayout>
  );
};

export default PartsLibrary;
