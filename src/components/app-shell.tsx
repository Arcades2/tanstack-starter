import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { signedInHome } from "@/domain/auth/constants";
import { siteConfig } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/ui/sidebar";
import { AppNav } from "./app-nav";
import { AppUserMenu } from "./app-user-menu";

export type AppShellProps = {
  sidebarOpen: boolean;
  children: ReactNode;
};

// The frame of signed-in pages: a sidebar that collapses to icons (a drawer
// on mobile) with the app's pages and the user's menu, and the page beside
// it. `sidebarOpen` is the state the user left it in.
export function AppShell({ sidebarOpen, children }: AppShellProps) {
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link to={signedInHome} />}
                size="lg"
                tooltip={siteConfig.name}
              >
                <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md font-semibold">
                  {siteConfig.name.charAt(0).toUpperCase()}
                </span>
                <span className="truncate font-semibold">
                  {siteConfig.name}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <AppNav />
        </SidebarContent>
        <SidebarFooter>
          <AppUserMenu />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center border-b px-4">
          <SidebarTrigger aria-label={m.ui_sidebar_toggle()} />
        </header>
        <div className="flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
