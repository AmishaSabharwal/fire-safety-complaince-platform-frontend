import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { listCustomers } from "@/services/customers";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";

export const ProjectCustomerStep = ({ form }: { form: UseFormReturn<any> }) => {
  const { data: customers, isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: () => listCustomers({ ordering: "name" }),
  });

  const [query, setQuery] = useState("");
  const filteredCustomers = useMemo(() => {
    if (!customers) return [];
    const q = query.trim().toLowerCase();
    if (q) {
      return customers.filter((c: any) => c?.name.toLowerCase().includes(q));
    }

    // show last 12 customers by default (most recent)
    return customers.slice(-12);
  }, [customers, query]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Select Customer</h3>
      <div className="mb-3">
        <Input
          placeholder="Search Customers..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          className="w-full pl-9"
        />
      </div>
      <FormField
        control={form.control}
        name="customer"
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                {filteredCustomers.map((customer: any) => (
                  <Card
                    key={customer.id}
                    className={`cursor-pointer transition-all hover:border-primary/50 relative overflow-hidden ${
                      field.value === customer.id
                        ? "border-primary ring-1 ring-primary shadow-sm"
                        : "border-border"
                    }`}
                    onClick={() => {
                      field.onChange(customer.id);
                      form.setValue("building", "");
                      form.setValue("floors", []);
                      form.setValue("assets_scope", []);
                    }}
                  >
                    {field.value === customer.id && (
                      <div className="absolute top-0 right-0 p-1 bg-primary text-primary-foreground rounded-bl-lg">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 12 12"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M10 3L4.5 8.5L2 6"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}
                    <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-xl font-bold text-muted-foreground border">
                        {customer.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm">
                          {customer.name}
                        </h4>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
};
