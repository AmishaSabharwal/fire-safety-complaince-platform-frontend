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

export const ResponsiblePersonStep = ({
  form,
}: {
  form: UseFormReturn<any>;
}) => (
  <div className="space-y-4">
    <FormField
      control={form.control}
      name="responsible_person_name"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Responsible Person *</FormLabel>
          <FormControl>
            <Input
              placeholder="Building Manager Name"
              {...field}
              onChange={(e) => {
                field?.onChange(e);
                form?.clearErrors("responsible_person_name");
              }}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="responsible_person_email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email *</FormLabel>
            <FormControl>
              <Input
                type="email"
                placeholder="manager@building.com"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("responsible_person_email");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="responsible_person_phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Phone *</FormLabel>
            <FormControl>
              <Input
                type="tel"
                placeholder="+44 20 1234 5678"
                {...field}
                onChange={(e) => {
                  field?.onChange(e);
                  form?.clearErrors("responsible_person_phone");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>

    <FormField
      control={form.control}
      name="access_instructions"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Access Instructions</FormLabel>
          <FormControl>
            <Textarea
              placeholder="Entry codes, key collection, etc."
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>
);
