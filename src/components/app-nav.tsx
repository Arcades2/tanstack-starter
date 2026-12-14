import { Link, type LinkProps, useMatchRoute } from "@tanstack/react-router";
import { HouseIcon, type LucideIcon } from "lucide-react";
import { m } from "@/paraglide/messages";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/ui/sidebar";

type NavItem = {
  to: NonNullable<LinkProps["to"]>;
  label: () => string;
  icon: LucideIcon;
};

// The pages of the sidebar, in order. A Feature adds its pages here.
const navItems: Array<NavItem> = [
  { to: "/home", label: m.ui_nav_home, icon: HouseIcon },
];

// The app's pages in the sidebar. The page shown, or one under it, is
// highlighted; following a link closes the drawer on mobile.
export function AppNav() {
  const matchRoute = useMatchRoute();
  const { setOpenMobile } = useSidebar();
  return (
    <nav aria-label={m.ui_nav_label()}>
      <SidebarGroup>
        <SidebarMenu>
          {navItems.map(({ to, label, icon: Icon }) => (
            <SidebarMenuItem key={to}>
              <SidebarMenuButton
                isActive={Boolean(matchRoute({ to, fuzzy: true }))}
                onClick={() => setOpenMobile(false)}
                render={<Link to={to} />}
                tooltip={label()}
              >
                <Icon />
                <span>{label()}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
}
