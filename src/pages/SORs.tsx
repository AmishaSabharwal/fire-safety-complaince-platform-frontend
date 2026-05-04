import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bold, Check, ChevronsUpDown, Italic, List, Underline } from "lucide-react";
import * as XLSX from "xlsx";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { api, extractResults } from "@/lib/api";

const REQUIRED_MARK = <span className="text-black"> *</span>;

type SorApiItem = {
    id: string | number;
    user_id?: number;
    user_email?: string;
    sor_code: string;
    short_description?: string;
    category: string;
    long_description?: string;
    price: string;
    unit: string;
    is_active?: boolean;
    created_at?: string;
    updated_at?: string;
};

type FilePreview = {
    fileName: string;
    sheetName?: string;
    headers: string[];
    rows: string[][];
};

export default function SORs() {
    const navigate = useNavigate();
    const { toast } = useToast();

    const categoryOptions = useMemo(
        () => [
            { value: "access_panel", label: "Access Panels" },
            { value: "access_tower", label: "Access Tower" },
            { value: "air_transfer_grilles", label: "Air Transfer Grilles" },
            { value: "associated_works", label: "Associated Works" },
            { value: "decoration", label: "Decoration" },
        ],
        [],
    );
    const unitOptions = useMemo(
        () => [
            { value: "no", label: "No" },
            { value: "week", label: "Week" },
            { value: "sqm", label: "SqM" },
            { value: "lm", label: "LM" },
            { value: "unit", label: "Unit" },
            { value: "it", label: "IT" },
            { value: "pr", label: "PR" },
            { value: "sm", label: "SM" },
        ],
        [],
    );

    const [activeTab, setActiveTab] = useState("manage");
    const [description, setDescription] = useState("");
    const [longDescription, setLongDescription] = useState("");
    const [sorCode, setSorCode] = useState("");
    const [category, setCategory] = useState("");
    const [categoryOpen, setCategoryOpen] = useState(false);
    const [price, setPrice] = useState("");
    const [unit, setUnit] = useState(unitOptions[0]?.value ?? "");
    const [unitsOpen, setUnitsOpen] = useState(false);
    const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
    const [bulkFile, setBulkFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<FilePreview | null>(null);
    const documentsInputRef = useRef<HTMLInputElement | null>(null);
    const [documentFiles, setDocumentFiles] = useState<File[]>([]);
    const [sorList, setSorList] = useState<SorApiItem[]>([]);
    const [listPage, setListPage] = useState(1);
    const listPageSize = 10;
    const [isListLoading, setIsListLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isBulkSaving, setIsBulkSaving] = useState(false);
    const [touched, setTouched] = useState({
        description: false,
        longDescription: false,
        sorCode: false,
        category: false,
        price: false,
        unit: false,
    });
    const [hasInteracted, setHasInteracted] = useState(false);
    const [serverWarnings, setServerWarnings] = useState<{ sorCode?: string }>({});
    const [sorFilter, setSorFilter] = useState("");

    const extractPaginated = <T,>(res: any): { results: T[]; next: string | null } => {
        const page = res?.data?.results && Array.isArray(res.data.results) ? res.data : res;
        const results = Array.isArray(page?.results) ? (page.results as T[]) : extractResults<T>(res);
        const next = typeof page?.next === "string" ? page.next : null;
        return { results, next };
    };

    const refreshSorList = async () => {
        setIsListLoading(true);
        try {
            const all: SorApiItem[] = [];
            let nextUrl: string | null = "/api/sor/";
            const seen = new Set<string>();

            for (let page = 0; page < 500 && nextUrl; page += 1) {
                if (seen.has(nextUrl)) break;
                seen.add(nextUrl);

                const res =
                    page === 0
                        ? await api.get(nextUrl, { page_size: 200 })
                        : await api.get(nextUrl);
                const { results, next } = extractPaginated<SorApiItem>(res);

                all.push(...results);
                nextUrl = next;
            }

            setSorList(all);
        } catch {
            // ignore
        } finally {
            setIsListLoading(false);
        }
    };

    useEffect(() => {
        void refreshSorList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const validation = useMemo(() => {
        const normalizedSorCode = sorCode.trim();
        const normalizedDescription = description.trim();
        const normalizedLongDescription = longDescription.trim();
        const normalizedPrice = price.trim();

        const warnings: Record<string, string | undefined> = {};

        if (!normalizedDescription) warnings.description = "Description is required.";
        if (!normalizedLongDescription) warnings.longDescription = "Long Description is required.";

        if (!normalizedSorCode) {
            warnings.sorCode = "SOR Code is required.";
        } else {
            const isDuplicateSorCode = sorList.some(
                (item) => (item.sor_code ?? "").trim().toLowerCase() === normalizedSorCode.toLowerCase(),
            );
            if (isDuplicateSorCode) warnings.sorCode = "SOR Code already exists. Please choose a unique code.";
        }

        if (!category) warnings.category = "Category is required.";

        if (!normalizedPrice) {
            warnings.price = "Price is required.";
        } else {
            const numericPrice = Number(normalizedPrice);
            if (!Number.isFinite(numericPrice) || numericPrice <= 0) warnings.price = "Enter a valid price greater than 0.";
        }

        if (!unit) warnings.unit = "Units is required.";

        const isValid = Object.values(warnings).every((v) => !v) && !serverWarnings.sorCode;

        return { warnings, isValid };
    }, [category, price, serverWarnings.sorCode, description, longDescription, sorCode, sorList, unit]);

    const canSave = validation.isValid && !isSaving;

    const warningTextClass = "text-sm text-red-600";
    const warningInputClass = "border-red-500 focus-visible:ring-red-500 focus-visible:ring-2";

    const showDescriptionWarning = (touched.description || hasInteracted) && !!validation.warnings.description;
    const showLongDescriptionWarning = (touched.longDescription || hasInteracted) && !!validation.warnings.longDescription;
    const sorCodeWarningText = validation.warnings.sorCode ?? serverWarnings.sorCode;
    const showSorCodeWarning = (touched.sorCode || hasInteracted) && !!sorCodeWarningText;
    const showCategoryWarning = (touched.category || hasInteracted) && !!validation.warnings.category;
    const showPriceWarning = (touched.price || hasInteracted) && !!validation.warnings.price;
    const showUnitWarning = (touched.unit || hasInteracted) && !!validation.warnings.unit;

    const onSave = async () => {
        if (isSaving) return;

        const normalizedSorCode = sorCode.trim();
        const normalizedDescription = description.trim();
        const normalizedLongDescription = longDescription.trim();
        if (!validation.isValid) {
            setTouched({
                description: true,
                longDescription: true,
                sorCode: true,
                category: true,
                price: true,
                unit: true,
            });
            return;
        }

        setIsSaving(true);
        try {
            await api.post("/api/sor/", {
                short_description: normalizedDescription,
                long_description: normalizedLongDescription,
                sor_code: normalizedSorCode,
                category,
                price: price.trim(),
                unit,
            });
            await refreshSorList();
            setListPage(1);
            if (serverWarnings.sorCode) setServerWarnings({});
            setDescription("");
            setLongDescription("");
            setSorCode("");
            setCategory("");
            setPrice("");
            setUnit(unitOptions[0]?.value ?? "");
            setDocumentFiles([]);
            setTouched({
                description: false,
                longDescription: false,
                sorCode: false,
                category: false,
                price: false,
                unit: false,
            });
            setHasInteracted(false);
            toast({ title: "Saved" });
            // Switch to list tab to show the newly created SOR
            setActiveTab("list");
        } catch (err: any) {
            const sorCodeError = err?.data?.sor_code?.[0];
            if (sorCodeError) {
                setServerWarnings({ sorCode: String(sorCodeError) });
                setTouched((prev) => ({ ...prev, sorCode: true }));
                return;
            }
            toast({
                title: "Save failed",
                description: sorCodeError ? `SOR Code: ${sorCodeError}` : err?.message || "Could not save SOR.",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const downloadSampleCsv = () => {
        const csv = [
            "short_description,sor_code,category,price,unit",
            "Fire door inspection rate,SOR-1001,access_panel,120.50,unit",
        ].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "sample_sor.csv";
        link.click();
        URL.revokeObjectURL(url);
    };

    const parseCsv = (text: string) => {
        const rows: string[][] = [];
        let row: string[] = [];
        let field = "";
        let inQuotes = false;

        const pushField = () => { row.push(field); field = ""; };
        const pushRow = () => {
            if (row.length === 1 && row[0] === "" && rows.length > 0) return;
            rows.push(row);
            row = [];
        };

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            const next = text[i + 1];
            if (ch === '"') {
                if (inQuotes && next === '"') { field += '"'; i++; }
                else inQuotes = !inQuotes;
                continue;
            }
            if (!inQuotes && (ch === "," || ch === "\n" || ch === "\r")) {
                pushField();
                if (ch === "\n") pushRow();
                if (ch === "\r" && next === "\n") i++;
                if (ch === "\r") pushRow();
                continue;
            }
            field += ch;
        }
        pushField();
        if (row.length > 0) pushRow();
        return rows;
    };

    const buildPreview = (aoa: any[][], fileName: string, sheetName?: string): FilePreview => {
        const normalized = (aoa || []).filter((r) => Array.isArray(r) && r.some((c) => `${c ?? ""}`.trim() !== ""));
        const headerRow = (normalized[0] ?? []).map((c) => `${c ?? ""}`.trim());
        const dataRows = normalized.slice(1).map((r) => (r ?? []).map((c) => `${c ?? ""}`));
        const maxCols = Math.max(headerRow.length, ...dataRows.map((r) => r.length), 0);
        const headers = headerRow.length > 0
            ? Array.from({ length: maxCols }).map((_, idx) => headerRow[idx] || `Column ${idx + 1}`)
            : Array.from({ length: maxCols }).map((_, idx) => `Column ${idx + 1}`);
        const rows = dataRows.map((r) => Array.from({ length: maxCols }).map((_, idx) => r[idx] ?? ""));
        return { fileName, sheetName, headers, rows };
    };

    const handleBulkFileSelected = async (file: File | null) => {
        setBulkFile(file);
        setFilePreview(null);
        if (!file) return;
        try {
            const ext = file.name.split(".").pop()?.toLowerCase();
            if (ext === "csv") {
                const text = await file.text();
                const rows = parseCsv(text);
                setFilePreview(buildPreview(rows, file.name));
                return;
            }
            if (ext === "xlsx" || ext === "xls") {
                const buf = await file.arrayBuffer();
                const wb = XLSX.read(buf, { type: "array" });
                const firstSheetName = wb.SheetNames[0];
                const ws = wb.Sheets[firstSheetName];
                const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" }) as any[][];
                setFilePreview(buildPreview(aoa, file.name, firstSheetName));
                return;
            }
            toast({ title: "Unsupported file type", description: "Please upload a .csv, .xlsx or .xls file.", variant: "destructive" });
        } catch (err: any) {
            toast({ title: "Preview failed", description: err?.message || "Could not preview this file.", variant: "destructive" });
        }
    };

    const normalizeHeaderKey = (value: string) =>
        value.trim().toLowerCase().replace(/[\s-]+/g, "_").replace(/[^a-z0-9_]/g, "");

    const normalizeMatchKey = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

    const resolveCategoryValue = (raw: string) => {
        const cleaned = raw.trim();
        if (!cleaned) return "";
        const direct = categoryOptions.find((o) => o.value === cleaned);
        if (direct) return direct.value;
        const key = normalizeMatchKey(cleaned);
        const byValue = categoryOptions.find((o) => normalizeMatchKey(o.value) === key);
        if (byValue) return byValue.value;
        const byLabel = categoryOptions.find((o) => normalizeMatchKey(o.label) === key);
        if (byLabel) return byLabel.value;
        const singularKey = key.endsWith("s") ? key.slice(0, -1) : key;
        const bySingularValue = categoryOptions.find((o) => normalizeMatchKey(o.value) === singularKey);
        if (bySingularValue) return bySingularValue.value;
        return cleaned;
    };

    const resolveUnitValue = (raw: string) => {
        const cleaned = raw.trim();
        if (!cleaned) return "";
        const direct = unitOptions.find((o) => o.value === cleaned);
        if (direct) return direct.value;
        const key = normalizeMatchKey(cleaned);
        const byValue = unitOptions.find((o) => normalizeMatchKey(o.value) === key);
        if (byValue) return byValue.value;
        const byLabel = unitOptions.find((o) => normalizeMatchKey(o.label) === key);
        if (byLabel) return byLabel.value;
        return cleaned;
    };

    const onBulkSave = async () => {
        if (isBulkSaving) return;
        if (!bulkFile || !filePreview) {
            toast({ title: "Choose a file", description: "Upload a .csv, .xlsx or .xls file.", variant: "destructive" });
            return;
        }

        const headerIndex = new Map<string, number>();
        filePreview.headers.forEach((h, idx) => headerIndex.set(normalizeHeaderKey(h), idx));

        const getIndex = (aliases: string[]) => {
            for (const a of aliases) {
                const idx = headerIndex.get(normalizeHeaderKey(a));
                if (typeof idx === "number") return idx;
            }
            return -1;
        };

        const idxDescription = getIndex(["short_description", "short description", "description", "desc"]);
        const idxSorCode = getIndex(["sor_code", "sor code", "sorcode", "code"]);
        const idxCategory = getIndex(["category"]);
        const idxPrice = getIndex(["price", "rate"]);
        const idxUnit = getIndex(["unit", "units", "uom"]);

        const missing: string[] = [];
        if (idxDescription < 0) missing.push("short_description");
        if (idxSorCode < 0) missing.push("sor_code");
        if (idxCategory < 0) missing.push("category");
        if (idxPrice < 0) missing.push("price");
        if (idxUnit < 0) missing.push("unit");

        if (missing.length > 0) {
            toast({ title: "Invalid template", description: `Missing column(s): ${missing.join(", ")}`, variant: "destructive" });
            return;
        }

        const existingSorCodes = new Set(sorList.map((i) => (i.sor_code ?? "").trim().toLowerCase()).filter(Boolean));
        const seenSorCodes = new Set<string>();
        const records: Array<{ rowNumber: number; payload: { short_description: string; sor_code: string; category: string; price: string; unit: string } }> = [];
        const prepErrors: string[] = [];

        filePreview.rows.forEach((r, index) => {
            const rowNumber = index + 2;
            const get = (idx: number) => `${r?.[idx] ?? ""}`.trim();
            const description = get(idxDescription);
            const sor_code = get(idxSorCode);
            const categoryRaw = get(idxCategory);
            const priceRaw = get(idxPrice);
            const unitRaw = get(idxUnit);

            const isEmptyRow = [description, sor_code, categoryRaw, priceRaw, unitRaw].every((v) => !v);
            if (isEmptyRow) return;

            if (!description) prepErrors.push(`Row ${rowNumber}: short_description is required.`);
            if (!sor_code) prepErrors.push(`Row ${rowNumber}: sor_code is required.`);
            if (!categoryRaw) prepErrors.push(`Row ${rowNumber}: category is required.`);
            if (!priceRaw) prepErrors.push(`Row ${rowNumber}: price is required.`);
            if (!unitRaw) prepErrors.push(`Row ${rowNumber}: unit is required.`);

            const normalizedSorCode = sor_code.trim().toLowerCase();
            if (normalizedSorCode) {
                if (existingSorCodes.has(normalizedSorCode)) prepErrors.push(`Row ${rowNumber}: sor_code already exists (${sor_code}).`);
                if (seenSorCodes.has(normalizedSorCode)) prepErrors.push(`Row ${rowNumber}: duplicate sor_code in file (${sor_code}).`);
                seenSorCodes.add(normalizedSorCode);
            }

            const priceClean = priceRaw.replace(/[^0-9.,-]/g, "").replace(/,/g, "");
            const priceNumber = Number(priceClean);
            if (!Number.isFinite(priceNumber) || priceNumber <= 0) prepErrors.push(`Row ${rowNumber}: invalid price (${priceRaw}).`);

            records.push({
                rowNumber,
                payload: {
                    short_description: description,
                    sor_code,
                    category: resolveCategoryValue(categoryRaw),
                    price: priceClean,
                    unit: resolveUnitValue(unitRaw),
                },
            });
        });

        const trimmedPrepErrors = prepErrors.slice(0, 10);
        if (trimmedPrepErrors.length > 0) {
            toast({ title: "Fix file errors", description: trimmedPrepErrors.join(" "), variant: "destructive" });
            return;
        }
        if (records.length === 0) {
            toast({ title: "No data", description: "No valid rows found in the uploaded file.", variant: "destructive" });
            return;
        }

        setIsBulkSaving(true);
        try {
            let created = 0;
            const failed: Array<{ rowNumber: number; message: string }> = [];
            const batchSize = 5;
            for (let i = 0; i < records.length; i += batchSize) {
                const batch = records.slice(i, i + batchSize);
                const settled = await Promise.allSettled(batch.map((b) => api.post("/api/sor/", b.payload)));
                settled.forEach((result, idx) => {
                    const meta = batch[idx];
                    if (!meta) return;
                    if (result.status === "fulfilled") { created += 1; return; }
                    const err: any = result.reason;
                    const message = err?.data?.sor_code?.[0]
                        ? `SOR Code: ${String(err.data.sor_code[0])}`
                        : err?.message || "Request failed.";
                    failed.push({ rowNumber: meta.rowNumber, message });
                });
            }

            await refreshSorList();
            setListPage(1);

            if (failed.length === 0) {
                toast({ title: "Uploaded", description: `${created} SOR(s) created.` });
                setBulkDialogOpen(false);
                setBulkFile(null);
                setFilePreview(null);
                // Switch to list tab after successful bulk upload
                setActiveTab("list");
                return;
            }

            const first = failed[0];
            toast({
                title: "Upload finished with errors",
                description: `${created} created, ${failed.length} failed. First error: Row ${first.rowNumber}: ${first.message}`,
                variant: "destructive",
            });
        } catch (err: any) {
            toast({ title: "Bulk upload failed", description: err?.message || "Could not upload SORs.", variant: "destructive" });
        } finally {
            setIsBulkSaving(false);
        }
    };

    const unitLabelByValue = useMemo(() => {
        const map = new Map(unitOptions.map((o) => [o.value, o.label] as const));
        return (value: string) => map.get(value) ?? value;
    }, [unitOptions]);

    const categoryLabelByValue = useMemo(() => {
        const map = new Map(categoryOptions.map((o) => [o.value, o.label] as const));
        return (value: string) => map.get(value) ?? (value || "—");
    }, [categoryOptions]);

    const sortedSorList = useMemo(() => {
        const copy = [...sorList];
        copy.sort((a, b) => {
            const aTime = a.created_at ? Date.parse(a.created_at) : Number.NaN;
            const bTime = b.created_at ? Date.parse(b.created_at) : Number.NaN;
            const aHasTime = Number.isFinite(aTime);
            const bHasTime = Number.isFinite(bTime);
            if (aHasTime && bHasTime && aTime !== bTime) return bTime - aTime;
            if (aHasTime && !bHasTime) return -1;
            if (!aHasTime && bHasTime) return 1;
            return (b.sor_code ?? "").toUpperCase().localeCompare((a.sor_code ?? "").toUpperCase());
        });
        return copy;
    }, [sorList]);

    const filteredSorList = useMemo(() => {
        const q = sorFilter.trim().toLowerCase();
        if (!q) return sortedSorList;
        return sortedSorList.filter((item) => (item.sor_code ?? "").toLowerCase().includes(q));
    }, [sortedSorList, sorFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredSorList.length / listPageSize));
    const safePage = Math.min(Math.max(listPage, 1), totalPages);
    const pagedItems = useMemo(() => {
        const start = (safePage - 1) * listPageSize;
        return filteredSorList.slice(start, start + listPageSize);
    }, [safePage, filteredSorList]);

    const pageItems = useMemo(() => {
        if (totalPages <= 7) return Array.from({ length: totalPages }, (_, idx) => idx + 1);
        const pages: Array<number | null> = [];
        const start = Math.max(2, safePage - 1);
        const end = Math.min(totalPages - 1, safePage + 1);
        pages.push(1);
        if (start > 2) pages.push(null);
        for (let p = start; p <= end; p++) pages.push(p);
        if (end < totalPages - 1) pages.push(null);
        pages.push(totalPages);
        return pages;
    }, [safePage, totalPages]);

    return (
        <AppLayout>
            {/*
              Outer wrapper: fills the available viewport height minus whatever
              AppLayout's header/nav consumes. `h-[calc(100vh-VAR)]` keeps the
              whole page scroll-free. Adjust the offset (e.g. 4rem) to match
              your AppLayout header height.
            */}
            <div className="flex flex-col h-[calc(100vh-8rem)] overflow-hidden">

                {/* ── Page header: title + action buttons ── */}
                <div className="flex flex-col gap-2 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between shrink-0">
                    <h1 className="text-xl font-semibold md:text-2xl">Manage SOR</h1>
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
                            BACK
                        </Button>
                        <Button
                            size="sm"
                            className="bg-black text-white hover:bg-black/90"
                            onClick={() => setBulkDialogOpen(true)}
                        >
                            BULK UPLOAD SOR
                        </Button>
                    </div>
                </div>

                {/* ── Tabs: fills remaining height, inner areas scroll independently ── */}
                <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="flex flex-col flex-1 min-h-0 px-4 pb-4"
                >
                    <TabsList className="shrink-0 w-full sm:w-auto self-start mb-3">
                        <TabsTrigger value="manage" className="flex-1 sm:flex-none">
                            Manage SOR
                        </TabsTrigger>
                        <TabsTrigger value="list" className="flex-1 sm:flex-none">
                            SOR List
                            {sorList.length > 0 && (
                                <span className="ml-1.5 rounded-full bg-black text-white text-[10px] font-semibold px-1.5 py-0.5 leading-none">
                                    {sorList.length}
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    {/* ════════════════════════════════
                        TAB 1 — Manage SOR (form)
                    ════════════════════════════════ */}
                    <TabsContent
                        value="manage"
                        className="flex-1 min-h-0 overflow-y-auto mt-0"
                    >
                        <Card className="h-full flex flex-col">
                            <CardContent className="flex-1 min-h-0 overflow-y-auto px-4 md:px-6 pt-5 grid gap-5 content-start">

                                {/* Row 1: Description + SOR Code */}
                                <div className="grid gap-5 md:grid-cols-2 items-start">
                                    <div className="grid gap-2">
                                        <Label>Description{REQUIRED_MARK}</Label>
                                        <Input
                                            value={description}
                                            onChange={(e) => {
                                                setDescription(e.target.value);
                                                if (!hasInteracted) setHasInteracted(true);
                                            }}
                                            onBlur={() =>
                                                setTouched((prev) => ({ ...prev, description: true }))
                                            }
                                            aria-invalid={showDescriptionWarning}
                                            className={cn(showDescriptionWarning && warningInputClass)}
                                        />
                                        {showDescriptionWarning && (
                                            <p className={warningTextClass}>{validation.warnings.description}</p>
                                        )}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>SOR Code{REQUIRED_MARK}</Label>
                                        <Input
                                            value={sorCode}
                                            onChange={(e) => {
                                                setSorCode(e.target.value);
                                                if (!hasInteracted) setHasInteracted(true);
                                                if (serverWarnings.sorCode) setServerWarnings({});
                                            }}
                                            onBlur={() =>
                                                setTouched((prev) => ({ ...prev, sorCode: true }))
                                            }
                                            aria-invalid={showSorCodeWarning}
                                            className={cn(showSorCodeWarning && warningInputClass)}
                                        />
                                        {showSorCodeWarning && (
                                            <p className={warningTextClass}>{sorCodeWarningText}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Row 2: Category + Price */}
                                <div className="grid gap-5 md:grid-cols-2 items-start">
                                    <div className="grid gap-2">
                                        <Label>Category{REQUIRED_MARK}</Label>
                                        <Popover
                                            open={categoryOpen}
                                            onOpenChange={(open) => {
                                                setCategoryOpen(open);
                                                if (!open) setTouched((prev) => ({ ...prev, category: true }));
                                            }}
                                        >
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    aria-expanded={categoryOpen}
                                                    className={cn(
                                                        "w-full justify-between font-normal h-10",
                                                        showCategoryWarning && "border-red-500",
                                                    )}
                                                >
                                                    {categoryOptions.find((o) => o.value === category)?.label ?? "Select category"}
                                                    <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                                <Command>
                                                    <CommandInput placeholder="Search ...." />
                                                    <CommandList>
                                                        <CommandEmpty>No category found.</CommandEmpty>
                                                        <CommandGroup>
                                                            {categoryOptions.map((o) => (
                                                                <CommandItem
                                                                    key={o.value}
                                                                    value={o.label}
                                                                    onSelect={() => {
                                                                        setCategory(o.value);
                                                                        if (!hasInteracted) setHasInteracted(true);
                                                                        setCategoryOpen(false);
                                                                    }}
                                                                >
                                                                    <Check className={cn("mr-2 h-4 w-4", category === o.value ? "opacity-100" : "opacity-0")} />
                                                                    {o.label}
                                                                </CommandItem>
                                                            ))}
                                                        </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                        {showCategoryWarning && (
                                            <p className={warningTextClass}>{validation.warnings.category}</p>
                                        )}
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>Price ( £ ){REQUIRED_MARK}</Label>
                                        <Input
                                            inputMode="decimal"
                                            value={price}
                                            onChange={(e) => {
                                                setPrice(e.target.value);
                                                if (!hasInteracted) setHasInteracted(true);
                                            }}
                                            onBlur={() =>
                                                setTouched((prev) => ({ ...prev, price: true }))
                                            }
                                            aria-invalid={showPriceWarning}
                                            className={cn(showPriceWarning && warningInputClass)}
                                        />
                                        {showPriceWarning && (
                                            <p className={warningTextClass}>{validation.warnings.price}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Long Description */}
                                <div className="grid gap-2">
                                    <Label>Long Description{REQUIRED_MARK}</Label>
                                    <div className={cn("rounded-md border border-input", showLongDescriptionWarning && "border-red-500")}>
                                        <div className="border-b border-input px-2 py-1">
                                            <ToggleGroup type="multiple" variant="default" size="sm" className="justify-start">
                                                <ToggleGroupItem value="bold" aria-label="Bold"><Bold className="h-4 w-4" /></ToggleGroupItem>
                                                <ToggleGroupItem value="italic" aria-label="Italic"><Italic className="h-4 w-4" /></ToggleGroupItem>
                                                <ToggleGroupItem value="underline" aria-label="Underline"><Underline className="h-4 w-4" /></ToggleGroupItem>
                                                <ToggleGroupItem value="list" aria-label="List"><List className="h-4 w-4" /></ToggleGroupItem>
                                            </ToggleGroup>
                                        </div>
                                        <Textarea
                                            value={longDescription}
                                            onChange={(e) => {
                                                setLongDescription(e.target.value);
                                                if (!hasInteracted) setHasInteracted(true);
                                            }}
                                            onBlur={() =>
                                                setTouched((prev) => ({ ...prev, longDescription: true }))
                                            }
                                            aria-invalid={showLongDescriptionWarning}
                                            className="min-h-[120px] md:min-h-[150px] rounded-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                                        />
                                    </div>
                                    {showLongDescriptionWarning && (
                                        <p className={warningTextClass}>{validation.warnings.longDescription}</p>
                                    )}
                                </div>

                                {/* Row 3: Documents + Units */}
                                <div className="grid gap-5 md:grid-cols-2 items-start">
                                    <div className="grid gap-2">
                                        <Label>Documents</Label>
                                        <input
                                            ref={documentsInputRef}
                                            type="file"
                                            multiple
                                            className="hidden"
                                            onChange={(e) => setDocumentFiles(Array.from(e.target.files ?? []))}
                                        />
                                        <div className="flex h-10 w-full box-border items-center overflow-hidden rounded-md border border-input bg-background">
                                            <button
                                                type="button"
                                                className="flex h-full shrink-0 items-center border-r border-input px-4 text-sm font-medium leading-none"
                                                onClick={() => documentsInputRef.current?.click()}
                                            >
                                                Choose Files
                                            </button>
                                            <div className="flex h-full flex-1 items-center px-3 text-sm text-muted-foreground leading-none truncate">
                                                {documentFiles.length > 0
                                                    ? documentFiles.length === 1
                                                        ? documentFiles[0]?.name
                                                        : `${documentFiles.length} files selected`
                                                    : "No file chosen"}
                                            </div>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Supported: png, jpg, jpeg, txt, pdf, doc, docx, csv, xls, xlsx, zip
                                        </p>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>Units{REQUIRED_MARK}</Label>
                                        <Popover
                                            open={unitsOpen}
                                            onOpenChange={(open) => {
                                                setUnitsOpen(open);
                                                if (!open) setTouched((prev) => ({ ...prev, unit: true }));
                                            }}
                                        >
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    aria-expanded={unitsOpen}
                                                    className={cn(
                                                        "w-full justify-between font-normal h-10",
                                                        showUnitWarning && "border-red-500",
                                                    )}
                                                >
                                                    {unitOptions.find((o) => o.value === unit)?.label ?? "Select units"}
                                                    <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                                <Command>
                                                    <CommandInput placeholder="Search ...." />
                                                    <CommandList>
                                                        <CommandEmpty>No units found.</CommandEmpty>
                                                        <CommandGroup>
                                                            {unitOptions.map((o) => (
                                                                <CommandItem
                                                                    key={o.value}
                                                                    value={o.label}
                                                                    onSelect={() => {
                                                                        setUnit(o.value);
                                                                        if (!hasInteracted) setHasInteracted(true);
                                                                        setUnitsOpen(false);
                                                                    }}
                                                                >
                                                                    <Check className={cn("mr-2 h-4 w-4", unit === o.value ? "opacity-100" : "opacity-0")} />
                                                                    {o.label}
                                                                </CommandItem>
                                                            ))}
                                                        </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                        {showUnitWarning && (
                                            <p className={warningTextClass}>{validation.warnings.unit}</p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>

                            {/* Sticky footer with Save button */}
                            <CardFooter className="shrink-0 border-t px-4 md:px-6 py-3 justify-end bg-background">
                                <Button
                                    className="w-full sm:w-auto bg-black text-white hover:bg-black/90"
                                    onClick={onSave}
                                    disabled={!canSave}
                                >
                                    {isSaving ? "SAVING..." : "SAVE"}
                                </Button>
                            </CardFooter>
                        </Card>
                    </TabsContent>

                    {/* ════════════════════════════════
                        TAB 2 — SOR List
                    ════════════════════════════════ */}
                    <TabsContent
                        value="list"
                        className="flex-1 min-h-0 overflow-hidden mt-0"
                    >
                        <Card className="h-full flex flex-col">
                            <CardHeader className="shrink-0 px-4 md:px-6 py-4">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <CardTitle className="text-lg md:text-xl font-semibold">SOR List</CardTitle>
                                    <div className="w-full sm:w-64">
                                        <Input
                                            placeholder="Search by SOR Code..."
                                            value={sorFilter}
                                            onChange={(e) => {
                                                setSorFilter(e.target.value);
                                                setListPage(1);
                                            }}
                                        />
                                    </div>
                                </div>
                            </CardHeader>

                            {/* Table area: scrolls independently */}
                            <CardContent className="flex-1 min-h-0 overflow-y-auto px-4 md:px-6 pb-0">
                                <div className="rounded-md border overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="whitespace-nowrap text-xs px-2">SOR CODE</TableHead>
                                                <TableHead className="whitespace-nowrap text-xs px-2">DESCRIPTION</TableHead>
                                                <TableHead className="whitespace-nowrap text-xs px-2">CATEGORY</TableHead>
                                                <TableHead className="whitespace-nowrap text-xs px-2">UNITS</TableHead>
                                                <TableHead className="whitespace-nowrap text-xs px-2 text-right">PRICE ( £ )</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {pagedItems.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                                                        {isListLoading
                                                            ? "Loading SORs..."
                                                            : sorFilter.trim()
                                                                ? "No SORs match your search."
                                                                : "No SORs yet."}
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                pagedItems.map((row) => (
                                                    <TableRow key={String(row.id)}>
                                                        <TableCell className="font-medium whitespace-nowrap text-xs px-2">
                                                            {row.sor_code || "—"}
                                                        </TableCell>
                                                        <TableCell className="text-xs px-2">
                                                            <div className="max-w-[120px] truncate">
                                                                {row.short_description || row.long_description || "—"}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-xs px-2">
                                                            <div className="max-w-[100px] truncate">
                                                                {categoryLabelByValue(row.category)}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-xs px-2 whitespace-nowrap">
                                                            {unitLabelByValue(row.unit)}
                                                        </TableCell>
                                                        <TableCell className="text-xs px-2 text-right whitespace-nowrap">
                                                            {row.price || "—"}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>

                            {/* Sticky pagination footer */}
                            <div className="shrink-0 border-t px-4 md:px-6 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between bg-background">
                                <div className="text-sm text-muted-foreground">
                                    Showing {safePage} of {totalPages} pages
                                </div>
                                <Pagination className="mx-0 w-auto justify-start sm:justify-end">
                                    <PaginationContent className="flex-wrap gap-1">
                                        <PaginationItem>
                                            <PaginationPrevious
                                                href="#"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setListPage((p) => Math.max(1, p - 1));
                                                }}
                                                className={safePage === 1 ? "pointer-events-none opacity-50" : undefined}
                                            />
                                        </PaginationItem>
                                        {pageItems.map((pageNumber, idx) =>
                                            !pageNumber ? (
                                                <PaginationItem key={`ellipsis-${idx}`}>
                                                    <PaginationLink
                                                        href="#"
                                                        onClick={(e) => e.preventDefault()}
                                                        className="pointer-events-none opacity-70"
                                                    >
                                                        ...
                                                    </PaginationLink>
                                                </PaginationItem>
                                            ) : (
                                                <PaginationItem key={pageNumber}>
                                                    <PaginationLink
                                                        href="#"
                                                        isActive={safePage === pageNumber}
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            setListPage(pageNumber);
                                                        }}
                                                    >
                                                        {pageNumber}
                                                    </PaginationLink>
                                                </PaginationItem>
                                            ),
                                        )}
                                        <PaginationItem>
                                            <PaginationNext
                                                href="#"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setListPage((p) => Math.min(totalPages, p + 1));
                                                }}
                                                className={safePage === totalPages ? "pointer-events-none opacity-50" : undefined}
                                            />
                                        </PaginationItem>
                                    </PaginationContent>
                                </Pagination>
                            </div>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* ── Bulk Upload Dialog (unchanged) ── */}
            <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
                <DialogContent className="p-0 w-[95vw] max-w-5xl h-[85vh] overflow-hidden flex flex-col">
                    <DialogHeader className="px-4 md:px-6 pt-5 md:pt-6">
                        <DialogTitle>Bulk Import SOR</DialogTitle>
                    </DialogHeader>
                    <div className="px-4 md:px-6 pb-6 pt-2 flex-1 min-h-0 overflow-auto">
                        <div className="flex justify-end">
                            <Button
                                className="bg-black text-white hover:bg-black/90 text-xs sm:text-sm"
                                onClick={downloadSampleCsv}
                            >
                                DOWNLOAD SAMPLE.CSV
                            </Button>
                        </div>
                        <div className="mt-4">
                            <Input
                                type="file"
                                accept=".csv,.xlsx,.xls"
                                onChange={(e) => void handleBulkFileSelected(e.target.files?.[0] ?? null)}
                            />
                        </div>
                        {filePreview && (
                            <div className="mt-5 min-w-0">
                                <div className="text-sm text-muted-foreground">
                                    Preview: {filePreview.fileName}
                                    {filePreview.sheetName && <span> • {filePreview.sheetName}</span>}
                                </div>
                                <div className="mt-2 w-full rounded-md border max-h-[45vh] overflow-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                {filePreview.headers.map((h, idx) => (
                                                    <TableHead key={`${h}-${idx}`} className="whitespace-nowrap">
                                                        {h || `Column ${idx + 1}`}
                                                    </TableHead>
                                                ))}
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filePreview.rows.slice(0, 50).map((r, rIdx) => (
                                                <TableRow key={rIdx}>
                                                    {filePreview.headers.map((_, cIdx) => (
                                                        <TableCell key={cIdx} className="whitespace-nowrap">
                                                            {r[cIdx] ?? ""}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                                <div className="mt-2 text-xs text-muted-foreground">
                                    Showing first {Math.min(50, filePreview.rows.length)} of {filePreview.rows.length} rows.
                                </div>
                            </div>
                        )}
                    </div>
                    <DialogFooter className="border-t px-4 md:px-6 py-4 flex-row gap-2 sm:gap-0">
                        <Button
                            variant="secondary"
                            disabled={isBulkSaving}
                            onClick={() => {
                                setBulkDialogOpen(false);
                                setBulkFile(null);
                                setFilePreview(null);
                            }}
                        >
                            CLOSE
                        </Button>
                        <Button
                            className="bg-black text-white hover:bg-black/90"
                            disabled={isBulkSaving}
                            onClick={() => void onBulkSave()}
                        >
                            {isBulkSaving ? "SAVING..." : "SAVE"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}