import { ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";

interface AppLayoutProps {
  children: ReactNode;
  styles?: any;
}

export const AppLayout = ({ children, styles = {} }: AppLayoutProps) => {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <main
            style={styles}
            className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-background p-4 md:p-6"
          >
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};
