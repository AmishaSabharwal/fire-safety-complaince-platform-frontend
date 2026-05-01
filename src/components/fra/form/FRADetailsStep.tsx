import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FRA_TYPE_CHOICES, SURVEY_TYPE_CHOICES } from "@/lib/fraConstants";
import { uploadFRADocument } from "@/services/fra";
import { Loader2, Upload, X, FileIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export const FRADetailsStep = ({ form }: { form: UseFormReturn<any> }) => {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const documents = form.watch("documents") || [];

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
      toast({ title: "Error", description: "Failed to upload files.", variant: "destructive" });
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="fra_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>FRA Type *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select FRA Type" />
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

        <FormField
          control={form.control}
          name="survey_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Survey Type *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Survey Type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {SURVEY_TYPE_CHOICES.map((choice) => (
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

        <FormField
          control={form.control}
          name="rlo_required"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Rlo required</FormLabel>
                <p className="text-xs text-muted-foreground">
                  Check if Resident Liaison Officer involvement is needed.
                </p>
              </div>
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description *</FormLabel>
            <FormControl>
              <Textarea 
                placeholder="Enter assessment description..." 
                className="min-h-[100px]"
                {...field} 
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="action_required"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Action Required *</FormLabel>
            <FormControl>
              <Textarea 
                placeholder="Enter required actions..." 
                className="min-h-[100px]"
                {...field} 
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="space-y-3">
        <FormLabel>Documents</FormLabel>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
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
              Supported: png, jpg, pdf, doc, xls, zip
            </p>
          </div>

          {documents.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {documents.map((doc: any, index: number) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-2 py-1.5 px-3">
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
