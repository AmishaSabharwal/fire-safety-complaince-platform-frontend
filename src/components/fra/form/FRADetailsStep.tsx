import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FRA_TYPE_CHOICES } from "@/lib/fraConstants";
import { uploadFRADocument } from "@/services/fra";
import { listCustomers } from "@/services/customers";
import { listBuildings } from "@/services/buildings";
import {
  Loader2,
  Upload,
  X,
  FileIcon,
  Bold,
  Italic,
  Underline,
  List,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const RichTextToolbar = () => (
  <div className="flex items-center gap-1 p-1 border-b bg-muted/30">
    <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0">
      <Bold className="h-3.5 w-3.5" />
    </Button>
    <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0">
      <Italic className="h-3.5 w-3.5" />
    </Button>
    <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0">
      <Underline className="h-3.5 w-3.5" />
    </Button>
    <div className="w-[1px] h-4 bg-border mx-1" />
    <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0">
      <List className="h-3.5 w-3.5" />
    </Button>
  </div>
);

export const FRADetailsStep = ({ form }: { form: UseFormReturn<any> }) => {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const documents = form.watch("documents") || [];
  const selectedCustomer = form.watch("customer");
  const selectedBuilding = form.watch("building");

  // Fetch customers (uses React Query cache from Step 1 — no extra network call)
  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: () => listCustomers(),
  });

  // Fetch building details to display the address as read-only
  const { data: buildings } = useQuery({
    queryKey: ["buildings", selectedCustomer],
    queryFn: () => listBuildings({ customer: selectedCustomer }),
    enabled: !!selectedCustomer,
  });

  // Resolve display names from already-fetched data
  const selectedCustomerObj = customers?.find(
    (c: any) => c.id === selectedCustomer,
  );
  const selectedBuildingObj = buildings?.find(
    (b: any) => b.id === selectedBuilding,
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const newDocuments = [...documents];
      for (const file of Array.from(files)) {
        const result = await uploadFRADocument(file);
        newDocuments.push(result);
      }
      form.setValue("documents", newDocuments);
      toast({ title: "Success", description: "Files uploaded successfully." });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload files.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeDocument = (index: number) => {
    const newDocuments = [...documents];
    newDocuments.splice(index, 1);
    form.setValue("documents", newDocuments);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="job_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Job Number *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  disabled
                  className="bg-muted/50 font-mono font-bold"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="fra_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {FRA_TYPE_CHOICES.map((choice) => (
                    <SelectItem key={choice.value} value={choice.value}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="action_required"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Action *</FormLabel>
            <div className="border rounded-md overflow-hidden focus-within:ring-1 focus-within:ring-ring">
              <RichTextToolbar />
              <FormControl>
                <Textarea
                  className="border-0 focus-visible:ring-0 min-h-[120px] rounded-none"
                  {...field}
                />
              </FormControl>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description *</FormLabel>
            <div className="border rounded-md overflow-hidden focus-within:ring-1 focus-within:ring-ring">
              <RichTextToolbar />
              <FormControl>
                <Textarea
                  className="border-0 focus-visible:ring-0 min-h-[120px] rounded-none"
                  {...field}
                />
              </FormControl>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="customer"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Customer</FormLabel>
              <FormControl>
                <Input
                  value={selectedCustomerObj?.name || field.value || ""}
                  disabled
                  className="bg-muted/50 cursor-not-allowed"
                  placeholder="Selected in Step 1"
                />
              </FormControl>
              <p className="text-[11px] text-muted-foreground mt-1">
                Customer is locked from Step 1
              </p>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="building"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Building Address</FormLabel>
              <FormControl>
                <Input
                  value={
                    selectedBuildingObj?.address ||
                    selectedBuildingObj?.name ||
                    field.value ||
                    ""
                  }
                  disabled
                  className="bg-muted/50 cursor-not-allowed"
                  placeholder="Selected in Step 1"
                />
              </FormControl>
              <p className="text-[11px] text-muted-foreground mt-1">
                Building is locked from Step 1
              </p>
            </FormItem>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          control={form.control}
          name="due_date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Due Date *</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="space-y-3">
        <FormLabel>Documents *</FormLabel>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              className="bg-white border-dashed border-2 hover:bg-muted/50"
              onClick={() => document.getElementById("file-upload")?.click()}
            >
              {uploading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              Choose files
            </Button>
            <input
              id="file-upload"
              type="file"
              multiple
              className="hidden"
              onChange={handleFileUpload}
            />
            <p className="text-xs text-muted-foreground">
              Note: Supported file extensions: png, jpg, jpeg, txt, pdf, doc,
              docx, csv, xls, xlsx, zip
            </p>
          </div>

          {documents.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {documents.map((doc: any, index: number) => (
                <Badge
                  key={index}
                  variant="secondary"
                  className="flex items-center gap-2 py-1.5 px-3"
                >
                  <FileIcon className="h-3 w-3" />
                  <span className="max-w-[150px] truncate">{doc.filename}</span>
                  <button type="button" onClick={() => removeDocument(index)}>
                    <X className="h-3 w-3 hover:text-destructive" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
