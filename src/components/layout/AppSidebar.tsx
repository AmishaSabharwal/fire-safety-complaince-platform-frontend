import {
  Package,
  ClipboardCheck,
  BookOpen,
  FileText,
  History,
  Home,
  Settings,
  Users,
  UserCog,
  Wrench,
  ChevronDown,
  Shield,
  BarChart3,
  Receipt,
  Clock,
  ListOrdered,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";

export const AppSidebar = () => {
  const {
    isAdmin,
    isManagement,
    isSurveyor,
    isComplianceOfficer,
    isOperations,
    isSiteTeam,
    isFinance,
    isCustomer,
    isContractor,
    roles,
  } = useAuth();
  const [workOrdersOpen, setWorkOrdersOpen] = useState(false);

  const mainNavItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: Home,
      show: roles.length > 0 && (!isComplianceOfficer || roles.length > 1),
    },
    {
      title: "Customers",
      url: "/customers",
      icon: Users,
      show: isAdmin || isManagement || isComplianceOfficer || isCustomer,
    },
    {
      title: "Asset Registry",
      url: "/assets",
      icon: Package,
      show:
        isAdmin ||
        isManagement ||
        isSurveyor ||
        isSiteTeam ||
        isContractor ||
        isCustomer,
    },
    {
      title: "Materials & Components",
      url: "/parts",
      icon: BookOpen,
      show:
        isAdmin ||
        isManagement ||
        isSurveyor ||
        isOperations ||
        isFinance ||
        isSiteTeam ||
        isContractor,
    },
    {
      title: "SORs",
      url: "/sors",
      icon: ListOrdered,
      show:
        isAdmin ||
        isManagement ||
        isSurveyor ||
        isOperations ||
        isComplianceOfficer ||
        isFinance,
    },
  ];

  const surveyItems = [
    {
      title: "Projects",
      url: "/fra",
      icon: FileText,
      show:
        isAdmin ||
        isManagement ||
        isSurveyor ||
        isOperations ||
        isComplianceOfficer ||
        isSiteTeam ||
        isContractor,
    },
    {
      title: "Surveys",
      url: "/surveys",
      icon: ClipboardCheck,
      show:
        isSurveyor ||
        isComplianceOfficer ||
        isFinance ||
        isAdmin ||
        isManagement,
    },
    {
      title: "Quotations",
      url: "/quotations",
      icon: Receipt,
      show:
        isAdmin ||
        isManagement ||
        isFinance ||
        isComplianceOfficer ||
        isCustomer,
    },
    {
      title: "Work Orders",
      url: "/work-orders",
      icon: Wrench,
      show:
        isAdmin ||
        isManagement ||
        isComplianceOfficer ||
        isOperations ||
        isSiteTeam ||
        isContractor ||
        isCustomer,
    },
    {
      title: "Timesheets",
      url: "/timesheets",
      icon: Clock,
      show:
        isAdmin || isManagement || isOperations || isSiteTeam || isContractor,
    },
  ];

  const reportItems = [
    {
      title: "Reports",
      url: "/reports",
      icon: FileText,
      show:
        isAdmin ||
        isManagement ||
        isSurveyor ||
        isOperations ||
        isComplianceOfficer ||
        isCustomer,
    },
    {
      title: "Compliance",
      url: "/compliance",
      icon: Shield,
      show: isAdmin || isManagement || isOperations || isComplianceOfficer,
    },
    {
      title: "Analytics",
      url: "/analytics",
      icon: BarChart3,
      show: isAdmin || isManagement || isOperations || isComplianceOfficer,
    },
    {
      title: "Audit Trail",
      url: "/audit-trail",
      icon: History,
      show: isAdmin || isManagement || isComplianceOfficer,
    },
  ];

  const settingsItems = [
    {
      title: "Teams",
      url: "/teams",
      icon: Users,
      show:
        isAdmin || isManagement || isOperations || isSiteTeam || isContractor,
    },
    {
      title: "Users",
      url: "/users",
      icon: UserCog,
      show: isAdmin || isManagement,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings,
      show: isAdmin,
    },
  ];

  const renderMenuItems = (items: typeof mainNavItems) =>
    items
      .filter((item) => item?.show)
      .map((item) => (
        <SidebarMenuItem key={item?.title}>
          <SidebarMenuButton asChild>
            <NavLink
              to={item?.url}
              className="flex items-center gap-3"
              activeClassName="bg-sidebar-accent text-sidebar-accent-foreground"
            >
              <item.icon className="h-4 w-4" />
              <span>{item?.title}</span>
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ));

  const renderSurveyWorkItems = () => {
    return surveyItems
      .filter((item) => item?.show)
      .map((item) => {
        if (item?.title !== "Work Orders") {
          return (
            <SidebarMenuItem key={item?.title}>
              <SidebarMenuButton asChild>
                <NavLink
                  to={item?.url}
                  className="flex items-center gap-3"
                  activeClassName="bg-sidebar-accent text-sidebar-accent-foreground"
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item?.title}</span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        }

        return (
          <SidebarMenuItem key={item?.title}>
            <SidebarMenuButton
              type="button"
              onClick={() => setWorkOrdersOpen((v) => !v)}
              className="flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-3">
                <item.icon className="h-4 w-4" />
                <span>{item?.title}</span>
              </span>
              <ChevronDown
                className={
                  workOrdersOpen
                    ? "h-4 w-4 transition-transform rotate-180"
                    : "h-4 w-4 transition-transform"
                }
              />
            </SidebarMenuButton>

            {workOrdersOpen && (
              <div className="mt-1 ml-7 space-y-1">
                <SidebarMenu>
                  {(isAdmin || isManagement || isOperations) && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <NavLink
                          to="/work-orders"
                          className="flex items-center gap-3 text-sm"
                          activeClassName="bg-sidebar-accent text-sidebar-accent-foreground"
                        >
                          <span>Task & Team Creation</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {(isAdmin ||
                    isManagement ||
                    isOperations ||
                    isSiteTeam ||
                    isComplianceOfficer ||
                    isContractor) && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <NavLink
                          to="/work-orders/jobs"
                          className="flex items-center gap-3 text-sm"
                          activeClassName="bg-sidebar-accent text-sidebar-accent-foreground"
                        >
                          <span>Jobs</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </div>
            )}
          </SidebarMenuItem>
        );
      });
  };

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold">Fire Safety</span>
            <span className="text-xs text-muted-foreground">
              Compliance Platform
            </span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(mainNavItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {surveyItems.some((item) => item?.show) && (
          <SidebarGroup>
            <SidebarGroupLabel>Surveys & Work</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderSurveyWorkItems()}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {reportItems.some((item) => item?.show) && (
          <SidebarGroup>
            <SidebarGroupLabel>Reports & Analytics</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderMenuItems(reportItems)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {settingsItems.some((item) => item?.show) && (
          <SidebarGroup>
            <SidebarGroupLabel>System</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderMenuItems(settingsItems)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
};
