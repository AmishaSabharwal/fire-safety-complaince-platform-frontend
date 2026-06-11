import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    Bold,
    Check,
    ChevronsUpDown,
    Italic,
    List,
    Underline,
    ArrowLeft,
} from "lucide-react";

import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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

import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { getSorById, getSorCategories, getSorUnits, SorCategory, SorUnit, updateSor } from "@/services/sor";

const REQUIRED_MARK = <span className="text-black"> *</span>;

export default function SORForm() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [description, setDescription] = useState("");
    const [longDescription, setLongDescription] = useState("");
    const [sorCode, setSorCode] = useState("");
    const [category, setCategory] = useState("");
    const [price, setPrice] = useState("");
    const [unit, setUnit] = useState("");

    const [categoryOpen, setCategoryOpen] = useState(false);
    const [unitsOpen, setUnitsOpen] = useState(false);
    const [categoryOptions, setCategoryOptions] = useState<SorCategory[]>([]);
    const [unitOptions, setUnitOptions] = useState<SorUnit[]>([]);

    const [hasInteracted, setHasInteracted] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const [categories, units] = await Promise.all([
                    getSorCategories(),
                    getSorUnits(),
                ]);
                setCategoryOptions(categories);
                setUnitOptions(units);
            } catch {
                toast({
                    title: "Error",
                    description: "Failed to load categories or units.",
                    variant: "destructive",
                });
            }
        };
        void load();
    }, []);

    useEffect(() => {
        const fetchSor = async () => {
            try {
                const data = await getSorById(id);

                setDescription(data.short_description || "");
                setLongDescription(data.description || "");
                setSorCode(data.sor_code || "");
                setCategory(data.category || "");
                setPrice(data.price || "");
                setUnit(data.unit || "");
            } catch {
                toast({
                    title: "Error",
                    description: "Failed to load SOR details.",
                    variant: "destructive",
                });
            } finally {
                setLoading(false);
            }
        };

        fetchSor();
    }, [id]);

    const validation = useMemo(() => {
        const warnings: Record<string, string | undefined> = {};

        if (!description.trim())
            warnings.description = "Description is required.";

        if (!longDescription.trim())
            warnings.longDescription = "Long Description is required.";

        if (!category)
            warnings.category = "Category is required.";

        if (!price.trim()) {
            warnings.price = "Price is required.";
        } else {
            const num = Number(price);
            if (!Number.isFinite(num) || num <= 0) {
                warnings.price = "Enter a valid price greater than 0.";
            }
        }

        if (!unit)
            warnings.unit = "Unit is required.";

        return {
            warnings,
            isValid: Object.values(warnings).every((v) => !v),
        };
    }, [description, longDescription, category, price, unit]);

    const warningTextClass = "text-sm text-red-600";
    const warningInputClass =
        "border-red-500 focus-visible:ring-red-500 focus-visible:ring-2";

    const onUpdate = async () => {
        if (!validation.isValid) {
            setHasInteracted(true);
            return;
        }

        setIsSaving(true);

        try {
            await updateSor(id!, {
                short_description: description.trim(),
                description: longDescription.trim(),
                category,
                price,
                unit,
            });

            toast({
                title: "Success",
                description: "SOR updated successfully.",
            });

            navigate(`/sor/${id}`);
        } catch (err: any) {
            toast({
                title: "Update Failed",
                description:
                    err?.message || "Unable to update SOR.",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="p-6">Loading...</div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="space-y-6 pb-20">
                <div className="flex items-center gap-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>

                    <div>
                        <h1 className="text-3xl font-bold">
                            Edit SOR
                        </h1>
                        <p className="text-muted-foreground">
                            Update SOR information
                        </p>
                    </div>
                </div>

                <Card>
                    <CardContent className="pt-6 grid gap-5">
                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Description{REQUIRED_MARK}</Label>
                                <Input
                                    value={description}
                                    onChange={(e) => {
                                        setDescription(e.target.value);
                                        setHasInteracted(true);
                                    }}
                                    className={cn(
                                        hasInteracted &&
                                        validation.warnings.description &&
                                        warningInputClass
                                    )}
                                />
                                {hasInteracted &&
                                    validation.warnings.description && (
                                        <p className={warningTextClass}>
                                            {validation.warnings.description}
                                        </p>
                                    )}
                            </div>

                            <div className="grid gap-2">
                                <Label>SOR Code</Label>
                                <Input
                                    value={sorCode}
                                    readOnly
                                    className="bg-muted"
                                />
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Category{REQUIRED_MARK}</Label>

                                <Popover
                                    open={categoryOpen}
                                    onOpenChange={setCategoryOpen}
                                >
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className="justify-between"
                                        >
                                            {categoryOptions.find((x) => x.id === category)?.name || "Select category"}
                                            <ChevronsUpDown className="h-4 w-4" />
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent className="p-0">
                                        <Command>
                                            <CommandInput />
                                            <CommandList>
                                                <CommandEmpty>
                                                    No category found
                                                </CommandEmpty>

                                                <CommandGroup>
                                                    {categoryOptions.map((item) => (
                                                        <CommandItem
                                                            key={item.id}
                                                            value={item.name}
                                                            onSelect={() => {
                                                                setCategory(item.id);
                                                                setCategoryOpen(false);
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    category === item.id
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />
                                                            {item.name}
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>

                            <div className="grid gap-2">
                                <Label>Price (£){REQUIRED_MARK}</Label>
                                <Input
                                    value={price}
                                    onChange={(e) =>
                                        setPrice(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label>
                                Long Description{REQUIRED_MARK}
                            </Label>

                            <div className="rounded-md border">
                                <div className="border-b px-2 py-1">
                                    <ToggleGroup
                                        type="multiple"
                                        size="sm"
                                        className="justify-start"
                                    >
                                        <ToggleGroupItem value="bold">
                                            <Bold className="h-4 w-4" />
                                        </ToggleGroupItem>

                                        <ToggleGroupItem value="italic">
                                            <Italic className="h-4 w-4" />
                                        </ToggleGroupItem>

                                        <ToggleGroupItem value="underline">
                                            <Underline className="h-4 w-4" />
                                        </ToggleGroupItem>

                                        <ToggleGroupItem value="list">
                                            <List className="h-4 w-4" />
                                        </ToggleGroupItem>
                                    </ToggleGroup>
                                </div>

                                <Textarea
                                    value={longDescription}
                                    onChange={(e) =>
                                        setLongDescription(e.target.value)
                                    }
                                    className="min-h-[150px] border-0"
                                />
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Units{REQUIRED_MARK}</Label>

                                <Popover
                                    open={unitsOpen}
                                    onOpenChange={setUnitsOpen}
                                >
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className="justify-between"
                                        >
                                            {unitOptions.find(
                                                (x) => x.id === unit
                                            )?.name || "Select unit"}

                                            <ChevronsUpDown className="h-4 w-4" />
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent className="p-0">
                                        <Command>
                                            <CommandInput />
                                            <CommandList>
                                                <CommandGroup>
                                                    {unitOptions.map((item) => (
                                                        <CommandItem
                                                            key={item.id}
                                                            value={item.name}
                                                            onSelect={() => {
                                                                setUnit(item.id);
                                                                setUnitsOpen(false);
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    unit === item.id
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />
                                                            {item.name}
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                    </CardContent>

                    <CardFooter className="border-t flex justify-between py-4">
                        <Button
                            variant="secondary"
                            onClick={() => navigate(-1)}
                        >
                            CANCEL
                        </Button>

                        <Button
                            className="bg-black text-white hover:bg-black/90"
                            onClick={onUpdate}
                            disabled={isSaving}
                        >
                            {isSaving
                                ? "UPDATING..."
                                : "UPDATE"}
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </AppLayout>
    );
}