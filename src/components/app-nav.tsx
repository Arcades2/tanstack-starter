import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, type LinkProps, useMatchRoute } from "@tanstack/react-router";
import { HouseIcon, type LucideIcon, NewspaperIcon } from "lucide-react";
import { hasPermission, type Permissions } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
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
  // What the page requires: the link shows only to users granted it.
  permissions?: Permissions;
};

// The pages of the sidebar, in order. A Feature adds its pages here, by URL:
// the Core never imports the Example.
const navItems: Array<NavItem> = [
  { to: "/home", label: m.ui_nav_home, icon: HouseIcon },
  {
    to: "/my-posts",
    label: m.posts_nav,
    icon: NewspaperIcon,
    permissions: { post: ["create"] },
  },
];

// The app's pages in the sidebar, those the user may open. The page shown,
// or one under it, is highlighted; following a link closes the drawer on
// mobile.
export function AppNav() {
  const matchRoute = useMatchRoute();
  const { setOpenMobile } = useSidebar();
  const { data: session } = useSuspenseQuery(authQueries.session());
  const items = navItems.filter(
    ({ permissions }) =>
      !permissions || (session && hasPermission(session.user, permissions)),
  );
  return (
    <nav aria-label={m.ui_nav_label()}>
      <SidebarGroup>
        <SidebarMenu>
          {items.map(({ to, label, icon: Icon }) => (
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
