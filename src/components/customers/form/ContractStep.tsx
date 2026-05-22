import { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

export const ContractStep = ({ form }: { form: UseFormReturn<any> }) => (
  <div className="space-y-6">
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form?.control}
          name="service_tier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Service Tier *</FormLabel>
              <Select onValueChange={field?.onChange} value={field?.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tier" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Standard">Standard</SelectItem>
                  <SelectItem value="Premium">Premium</SelectItem>
                  <SelectItem value="Enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form?.control}
          name="renewal_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Renewal Type *</FormLabel>
              <Select onValueChange={field?.onChange} value={field?.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="auto_renew">Auto-Renew</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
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
          name="contract_start_date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contract Start *</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form?.control}
          name="contract_end_date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contract End *</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  {...field}
                  min={new Date().toISOString().split("T")[0]}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={form?.control}
        name="contract_value"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Annual Contract Value (£) *</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={0}
                placeholder="50000"
                {...field}
                value={field?.value ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
    <div className="border-t pt-6">
      <h3 className="text-sm font-semibold text-foreground mb-3">Notes</h3>
      <FormField
        control={form?.control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <Textarea placeholder="Any additional notes..." {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  </div>
);
