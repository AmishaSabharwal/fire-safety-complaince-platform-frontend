import { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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

export const BillingStep = ({ form }: { form: UseFormReturn<any> }) => (
  <div className="space-y-4">
    <FormField
      control={form?.control}
      name="billing_address"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Billing Address *</FormLabel>
          <FormControl>
            <Textarea
              placeholder="123 Main Street, London, UK"
              {...field}
              onChange={(e) => {
                field?.onChange(e);
                form?.clearErrors("billing_address");
              }}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form?.control}
        name="invoice_email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Invoice Email *</FormLabel>
            <FormControl>
              <Input
                type="email"
                placeholder="accounts@acme.com"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("invoice_email");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="payment_terms"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Payment Terms *</FormLabel>
            <Select
              value={field?.value}
              onValueChange={(value) => {
                field?.onChange(value);
                form?.clearErrors("payment_terms");
              }}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select terms" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Net 14">Net 14</SelectItem>
                <SelectItem value="Net 30">Net 30</SelectItem>
                <SelectItem value="Net 45">Net 45</SelectItem>
                <SelectItem value="Net 60">Net 60</SelectItem>
                <SelectItem value="Net 90">Net 90</SelectItem>
                <SelectItem value="Due on Receipt">Due on Receipt</SelectItem>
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
        name="credit_limit"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Credit Limit (£) *</FormLabel>
            <FormControl>
              <Input
                type="number"
                placeholder="10000"
                {...field}
                value={field?.value ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="purchase_order_required"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center gap-3 space-y-0 pt-6">
            <FormControl>
              <Checkbox
                checked={field?.value}
                onCheckedChange={field?.onChange}
              />
            </FormControl>
            <FormLabel className="font-normal">PO Required</FormLabel>
          </FormItem>
        )}
      />
    </div>
  </div>
);
