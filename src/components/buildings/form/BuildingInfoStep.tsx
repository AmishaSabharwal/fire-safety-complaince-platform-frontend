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

export const BuildingInfoStep = ({ form }: { form: UseFormReturn<any> }) => (
  <div className="space-y-4">
    <FormField
      control={form?.control}
      name="name"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Building Name *</FormLabel>
          <FormControl>
            <Input
              placeholder="Tower Block A"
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
      name="address"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Address *</FormLabel>
          <FormControl>
            <Textarea
              placeholder="123 Main Street, London, UK"
              {...field}
              onChange={(e) => {
                field?.onChange(e);
                form?.clearErrors("address");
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
        name="reference_code"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Reference Code *</FormLabel>
            <FormControl>
              <Input placeholder="BLD-001" {...field} disabled />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form?.control}
        name="total_floors"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Total Floors *</FormLabel>
            <FormControl>
              <Input type="number" min={1} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>

    <FormField
      control={form?.control}
      name="building_type"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Building Type *</FormLabel>
          <Select
            value={field?.value}
            onValueChange={(value) => {
              field?.onChange(value);
              form?.clearErrors("building_type");
            }}
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Select building type" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="residential">Residential</SelectItem>
              <SelectItem value="commercial">Commercial</SelectItem>
              <SelectItem value="industrial">Industrial</SelectItem>
              <SelectItem value="educational">Educational</SelectItem>
              <SelectItem value="healthcare">Healthcare</SelectItem>
              <SelectItem value="mixed">Mixed</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>
);
