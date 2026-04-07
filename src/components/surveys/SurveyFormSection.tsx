import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface FormField {
  name: string;
  label: string;
  type: "text" | "number" | "condition" | "textarea" | "checkbox";
  required?: boolean;
}

interface SurveyFormSectionProps {
  title: string;
  fields: FormField[];
  formData: Record<string, any>;
  onChange: (field: string, value: any) => void;
  disabled?: boolean;
  errors?: Record<string, boolean>;
}

const conditionOptions = [
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
  { value: "defective", label: "Defective" },
  { value: "missing", label: "Missing" },
  { value: "n/a", label: "N/A" },
];

export const SurveyFormSection = ({
  title,
  fields,
  formData,
  onChange,
  disabled,
  errors,
}: SurveyFormSectionProps) => {
  const renderField = (field: FormField) => {
    const value = formData[field.name] || "";
    const hasError = errors?.[field.name];

    switch (field.type) {
      case "condition":
        return (
          <Select
            value={value}
            onValueChange={(v) => onChange(field.name, v)}
            disabled={disabled}
          >
            <SelectTrigger className={cn("w-full", hasError && "border-destructive ring-destructive")}>
              <SelectValue placeholder="Select condition" />
            </SelectTrigger>
            <SelectContent>
              {conditionOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "textarea":
        return (
          <Textarea
            value={value}
            onChange={(e) => onChange(field.name, e.target.value)}
            placeholder={`Enter ${field.label.toLowerCase()}`}
            disabled={disabled}
            rows={4}
            className={cn(hasError && "border-destructive ring-destructive")}
          />
        );

      case "number":
        return (
          <Input
            type="number"
            value={value}
            onChange={(e) => onChange(field.name, e.target.value)}
            placeholder="0"
            disabled={disabled}
            inputMode="numeric"
            className={cn(hasError && "border-destructive ring-destructive")}
          />
        );

      case "checkbox":
        return (
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => onChange(field.name, e.target.checked)}
              disabled={disabled}
              className="h-4 w-4 rounded border-input"
            />
            <span className="text-sm text-muted-foreground">Yes</span>
          </div>
        );

      default:
        return (
          <Input
            type="text"
            value={value}
            onChange={(e) => onChange(field.name, e.target.value)}
            placeholder={`Enter ${field.label.toLowerCase()}`}
            disabled={disabled}
            className={cn(hasError && "border-destructive ring-destructive")}
          />
        );
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`grid gap-4 ${fields.length > 2 ? "grid-cols-2" : "grid-cols-1"}`}>
          {fields.map((field) => (
            <div key={field.name} className={field.type === "textarea" ? "col-span-full" : ""}>
              <Label className={cn("text-xs mb-1.5 block", errors?.[field.name] ? "text-destructive" : "text-muted-foreground")}>
                {field.label}
                {field.required && <span className="text-destructive ml-0.5">*</span>}
              </Label>
              {renderField(field)}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
