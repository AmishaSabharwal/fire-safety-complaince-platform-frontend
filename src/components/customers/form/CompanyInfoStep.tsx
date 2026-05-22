import { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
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

const industrySectors = [
  "Housing Association",
  "Local Authority",
  "Private Landlord",
  "Commercial",
  "NHS Trust",
  "Education",
  "Hospitality",
  "Retail",
  "Other",
];

export const CompanyInfoStep = ({ form }: { form: UseFormReturn<any> }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form?.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Company Name *</FormLabel>
            <FormControl>
              <Input
                placeholder="Acme Properties Ltd"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("name");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="company_logo"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Company Logo</FormLabel>

            <FormControl>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  field?.onChange(e.target.files?.[0]);
                }}
              />
            </FormControl>

            <FormMessage />
          </FormItem>
        )}
      />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form?.control}
        name="account_reference"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Account Reference *</FormLabel>
            <FormControl>
              <Input placeholder="ACC-001" {...field} disabled />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="contract_status"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Status *</FormLabel>
            <Select
              value={field?.value}
              onValueChange={(value) => {
                field?.onChange(value);
                form?.clearErrors("contract_status");
              }}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form?.control}
        name="industry_sector"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Industry Sector *</FormLabel>
            <Select
              value={field?.value}
              onValueChange={(value) => {
                field?.onChange(value);
                form?.clearErrors("industry_sector");
              }}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select sector" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {industrySectors?.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="website"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Website *</FormLabel>
            <FormControl>
              <Input
                placeholder="https://example.com"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("website");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form?.control}
        name="company_reg_number"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Company Reg. Number *</FormLabel>
            <FormControl>
              <Input
                placeholder="12345678"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("company_reg_number");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="vat_number"
        render={({ field }) => (
          <FormItem>
            <FormLabel>VAT Number *</FormLabel>
            <FormControl>
              <Input
                placeholder="GB123456789"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("vat_number");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  </div>
);
