import { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export const ContactsStep = ({ form }: { form: UseFormReturn<any> }) => (
  <div className="space-y-6">
    <div>
      <h3 className="text-sm font-semibold text-foreground mb-3">
        Primary Contact
      </h3>
      <div className="space-y-4">
        <FormField
          control={form?.control}
          name="primary_contact_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Name *</FormLabel>
              <FormControl>
                <Input
                  placeholder="John Smith"
                  {...field}
                  onChange={(e) => {
                    field?.onChange(e);
                    form?.clearErrors("primary_contact_name");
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
            name="primary_contact_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email *</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="john@acme.com"
                    {...field}
                    onChange={(e) => {
                      field?.onChange(e);
                      form?.clearErrors("primary_contact_email");
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form?.control}
            name="primary_contact_phone"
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
                      form?.clearErrors("primary_contact_phone");
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
    <div className="border-t pt-6">
      <h3 className="text-sm font-semibold text-foreground mb-3">
        Secondary Contact
      </h3>
      <div className="space-y-4">
        <FormField
          control={form?.control}
          name="secondary_contact_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Name</FormLabel>
              <FormControl>
                <Input placeholder="Jane Doe" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form?.control}
            name="secondary_contact_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="jane@acme.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form?.control}
            name="secondary_contact_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input type="tel" placeholder="+44 20 9876 5432" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  </div>
);
