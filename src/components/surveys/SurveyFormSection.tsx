import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import { getSubFormTemplate } from "@/lib/subforms";

export interface FormField {
  name: string;
  label: string;
  type:
    | "text"
    | "number"
    | "condition"
    | "textarea"
    | "checkbox"
    | "radio"
    | "date"
    | "datetime"
    | "file"
    | "subform";
  required?: boolean;
  options?: string[];
}

interface SurveyFormSectionProps {
  title: string;
  fields: FormField[];
  formData: Record<string, any>;
  onChange: (field: string, value: any) => void;
  disabled?: boolean;
  errors?: Record<string, boolean>;
  subformDepth?: number;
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
  subformDepth = 0,
}: SurveyFormSectionProps) => {
  const getOptions = (field: FormField) => {
    const custom = (field.options || [])
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 50);

    if (custom.length > 0) {
      return custom.map((opt) => ({ value: opt, label: opt }));
    }

    return conditionOptions;
  };

  const renderField = (field: FormField) => {
    const value = formData[field.name] ?? "";
    const hasError = errors?.[field.name];

    switch (field.type) {
      case "condition":
        return (
          <Select
            value={String(value || "")}
            onValueChange={(v) => onChange(field.name, v)}
            disabled={disabled}
          >
            <SelectTrigger
              className={cn(
                "w-full",
                hasError && "border-destructive ring-destructive",
              )}
            >
              <SelectValue placeholder="Select condition" />
            </SelectTrigger>
            <SelectContent>
              {getOptions(field).map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "radio": {
        const options = (field.options || [])
          .map((s) => String(s).trim())
          .filter(Boolean);
        const finalOptions = options.length > 0 ? options : ["Yes", "No"];
        return (
          <RadioGroup
            value={String(value || "")}
            onValueChange={(v) => onChange(field.name, v)}
            disabled={disabled}
            className={cn(
              "grid gap-2",
              hasError && "rounded-md border border-destructive p-2",
            )}
          >
            {finalOptions.map((opt) => (
              <div key={opt} className="flex items-center gap-2">
                <RadioGroupItem value={opt} id={`${field.name}-${opt}`} />
                <Label
                  htmlFor={`${field.name}-${opt}`}
                  className="text-sm text-muted-foreground"
                >
                  {opt}
                </Label>
              </div>
            ))}
          </RadioGroup>
        );
      }

      case "textarea":
        return (
          <Textarea
            value={String(value || "")}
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
            value={String(value || "")}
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

      case "date":
        return (
          <Input
            type="date"
            value={String(value || "")}
            onChange={(e) => onChange(field.name, e.target.value)}
            disabled={disabled}
            className={cn(hasError && "border-destructive ring-destructive")}
          />
        );

      case "datetime":
        return (
          <Input
            type="datetime-local"
            value={String(value || "")}
            onChange={(e) => onChange(field.name, e.target.value)}
            disabled={disabled}
            className={cn(hasError && "border-destructive ring-destructive")}
          />
        );

      case "file":
        return (
          <div className="space-y-2">
            <Input
              type="file"
              disabled={disabled}
              onChange={(e) => {
                const file = e.target.files?.[0];
                // Store filename only (safe for JSON submission). Actual file upload needs a dedicated API.
                onChange(field.name, file ? file.name : "");
              }}
              className={cn(hasError && "border-destructive ring-destructive")}
            />
            {value ? (
              <div className="text-xs text-muted-foreground">
                Selected: {String(value)}
              </div>
            ) : null}
          </div>
        );

      case "subform": {
        if (subformDepth >= 1) {
          return (
            <div className="text-xs text-muted-foreground">
              Nested sub-forms are not supported.
            </div>
          );
        }

        const templateId = field.options?.[0];
        const template = templateId
          ? getSubFormTemplate(templateId)
          : undefined;
        if (!template) {
          return (
            <div className="text-xs text-muted-foreground">
              Select a sub-form template in Form Builder.
            </div>
          );
        }

        const prefix = `${field.name}__`;
        const nestedFields: FormField[] = (template.order || [])
          .map((k) => template.fields.find((ff) => ff.fieldKey === k))
          .filter(Boolean)
          .map((ff) => ({
            name: `${prefix}${ff!.fieldKey}`,
            label: ff!.label,
            type: ff!.fieldType as any,
            required: ff!.required,
            options: ff!.options,
          }));

        const fallbackFields: FormField[] = template.fields.map((ff) => ({
          name: `${prefix}${ff.fieldKey}`,
          label: ff.label,
          type: ff.fieldType as any,
          required: ff.required,
          options: ff.options,
        }));

        const fieldsToRender =
          nestedFields.length > 0 ? nestedFields : fallbackFields;

        return (
          <div
            className={cn(
              "rounded-md border p-3",
              hasError && "border-destructive",
            )}
          >
            <div className="text-xs font-medium text-muted-foreground mb-3">
              Sub-Form: {template.name}
            </div>
            <SurveyFormSection
              title={template.name}
              fields={fieldsToRender}
              formData={formData}
              onChange={onChange}
              disabled={disabled}
              errors={errors}
              subformDepth={subformDepth + 1}
            />
          </div>
        );
      }

      default:
        return (
          <Input
            type="text"
            value={String(value || "")}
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
        <div
          className={`grid gap-4 ${fields.length > 2 ? "grid-cols-2" : "grid-cols-1"}`}
        >
          {fields.map((field) => (
            <div
              key={field.name}
              className={
                field.type === "textarea" ||
                field.type === "file" ||
                field.type === "subform"
                  ? "col-span-full"
                  : ""
              }
            >
              <Label
                className={cn(
                  "text-xs mb-1.5 block",
                  errors?.[field.name]
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {field.label}
                {field.required && (
                  <span className="text-destructive ml-0.5">*</span>
                )}
              </Label>
              {renderField(field)}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
