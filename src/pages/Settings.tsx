import { useState } from "react";
import {
  Building2,
  Bell,
  Database,
  Loader2,
  Shield,
  Palette,
  FormInput,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AppLayout } from "@/components/layout/AppLayout";
import { ComplianceManager } from "@/components/settings/ComplianceManager";
import { CompanyProfileManager } from "@/components/settings/CompanyProfileManager";
import { CustomStatusManager } from "@/components/settings/CustomStatusManager";
import { SurveyFormFieldManager } from "@/components/settings/SurveyFormFieldManager";
import { api } from "@/lib/api";
import { toast } from "sonner";

const settingsNav = [
  { id: "compliance", label: "Compliance", icon: Shield, disabled: false },
  { id: "company", label: "Company Profile", icon: Building2, disabled: false },
  { id: "statuses", label: "Custom Statuses", icon: Palette, disabled: false },
  {
    id: "form-builder",
    label: "Form Builder",
    icon: FormInput,
    disabled: false,
  },
  { id: "demo-data", label: "Demo Data", icon: Database, disabled: false },
  { id: "notifications", label: "Notifications", icon: Bell, disabled: true },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState("compliance");
  const [isSeeding, setIsSeeding] = useState(false);

  const handleSeedDemoData = async () => {
    setIsSeeding(true);
    try {
      const data = await api.post<{
        success: boolean;
        message: string;
        error?: string;
      }>("/api/settings/seed-demo-images/");
      if (data.success) {
        toast.success(data.message);
      } else {
        toast.error(data.error || "Failed to seed demo data");
      }
    } catch (error: any) {
      console.error("Error seeding demo data:", error);
      toast.error(error.message || "Failed to seed demo data");
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">
            Manage your application configuration
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          <nav className="flex lg:flex-col gap-1 lg:w-48 flex-shrink-0 overflow-x-auto pb-2 lg:pb-0">
            {settingsNav.map((item) => (
              <button
                key={item.id}
                onClick={() => !item.disabled && setActiveSection(item.id)}
                disabled={item.disabled}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  activeSection === item.id
                    ? "bg-muted text-foreground"
                    : item.disabled
                      ? "text-muted-foreground/50 cursor-not-allowed"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.disabled && (
                  <span className="text-xs text-muted-foreground/50 ml-1">
                    (Soon)
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex-1 min-w-0">
            {activeSection === "compliance" && <ComplianceManager />}
            {activeSection === "company" && <CompanyProfileManager />}
            {activeSection === "statuses" && <CustomStatusManager />}
            {activeSection === "form-builder" && <SurveyFormFieldManager />}

            {activeSection === "demo-data" && (
              <Card>
                <CardHeader>
                  <CardTitle>Demo Data</CardTitle>
                  <CardDescription>
                    Generate placeholder images for floor plans and survey
                    photos
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    This will generate SVG placeholder images for:
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                    <li>All floors without floor plan images</li>
                    <li>Survey defects that don't have associated photos</li>
                  </ul>
                  <Button
                    onClick={handleSeedDemoData}
                    disabled={isSeeding}
                    className="mt-4"
                  >
                    {isSeeding ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating Images...
                      </>
                    ) : (
                      <>
                        <Database className="mr-2 h-4 w-4" />
                        Seed Demo Images
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            {activeSection === "notifications" && (
              <Card>
                <CardHeader>
                  <CardTitle>Notification Templates</CardTitle>
                  <CardDescription>
                    Configure email templates and notification settings
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Coming soon...</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
