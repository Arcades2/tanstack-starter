import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronsUpDownIcon,
  LanguagesIcon,
  LogOutIcon,
  ShieldIcon,
  SunMoonIcon,
  UserIcon,
} from "lucide-react";
import { authMutations } from "@/domain/auth/mutations";
import { hasPermission } from "@/domain/auth/permissions";
import { authQueries } from "@/domain/auth/queries";
import type { SessionUser } from "@/domain/auth/server-fns";
import { m } from "@/paraglide/messages";
import { locales } from "@/paraglide/runtime";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/ui/sidebar";
import { LocaleRadioGroup } from "./locale-switcher";
import { ThemeRadioGroup } from "./theme-switcher";

// The signed-in user at the foot of the sidebar, and their menu: profile,
// administration if they may list users, theme, language, sign out. It
// reads the session itself, so a new name shows as soon as it is saved.
export function AppUserMenu() {
  const { data: session } = useSuspenseQuery(authQueries.session());
  const { isMobile, setOpenMobile } = useSidebar();
  const navigate = useNavigate();
  const signOut = useMutation(authMutations.signOut());
  if (!session) {
    return null;
  }
  const { user } = session;
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                className="data-popup-open:bg-sidebar-accent"
                size="lg"
              />
            }
          >
            <UserAvatar user={user} />
            <UserIdentity user={user} />
            <ChevronsUpDownIcon className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="min-w-56"
            side={isMobile ? "bottom" : "right"}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2 text-foreground">
                <UserAvatar user={user} />
                <UserIdentity user={user} />
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setOpenMobile(false)}
              render={<Link to="/profile" />}
            >
              <UserIcon />
              {m.auth_profile_link()}
            </DropdownMenuItem>
            {hasPermission(user, { user: ["list"] }) ? (
              <DropdownMenuItem
                onClick={() => setOpenMobile(false)}
                render={<Link to="/admin" />}
              >
                <ShieldIcon />
                {m.auth_admin_link()}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <SunMoonIcon />
                {m.ui_theme_label()}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <ThemeRadioGroup />
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            {locales.length > 1 ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <LanguagesIcon />
                  {m.ui_locale_label()}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <LocaleRadioGroup />
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signOut.isPending}
              onClick={() =>
                signOut.mutate(undefined, {
                  onSuccess: () => navigate({ to: "/" }),
                })
              }
            >
              <LogOutIcon />
              {m.auth_sign_out_button()}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
type UserAvatarProps = { user: SessionUser };

function UserAvatar({ user: { name, image } }: UserAvatarProps) {
  return (
    <Avatar className="size-8 rounded-md">
      {image ? <AvatarImage alt="" src={image} /> : null}
      <AvatarFallback className="rounded-md">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
type UserIdentityProps = { user: SessionUser };

function UserIdentity({ user: { name, email } }: UserIdentityProps) {
  return (
    <span className="grid flex-1 text-left text-sm leading-tight">
      <span className="truncate font-medium">{name}</span>
      <span className="text-muted-foreground truncate text-xs">{email}</span>
    </span>
  );
}

// "Ada Lovelace" → "AL": the first letter of the first two words.
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}
