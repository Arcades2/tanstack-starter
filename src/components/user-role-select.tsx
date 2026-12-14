import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { authMutations } from "@/domain/auth/mutations";
import {
  defaultRole,
  isRole,
  type Role,
  roleNames,
} from "@/domain/auth/permissions";
import type { AdminUser } from "@/domain/auth/server-fns";
import { m } from "@/paraglide/messages";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/select";

const roleLabels = {
  user: m.auth_role_user,
  admin: m.auth_role_admin,
} satisfies Record<Role, () => string>;

// pas de typing inline pour les components. on fait et exporte un type pour les props. Plus globalement on utilise toujours les types plutos que les interfaces (sauf pour étendre les interfaces d'autres librairies)
export type UserRoleSelectProps = {
  user: AdminUser;
  disabled: boolean;
};

// The role of a user in the administration's list, and the control that
// changes it. The change signs them out everywhere.
export function UserRoleSelect({ user, disabled }: UserRoleSelectProps) {
  const setRole = useMutation(authMutations.setRole());
  const items = roleNames.map((role) => ({
    value: role,
    label: roleLabels[role](),
  }));
  return (
    <Select
      disabled={disabled || setRole.isPending}
      items={items}
      onValueChange={(role) => {
        if (!isRole(role)) {
          return;
        }
        setRole.mutate(
          { userId: user.id, role },
          {
            onSuccess: () =>
              toast.success(m.auth_admin_role_changed({ name: user.name })),
          },
        );
      }}
      value={isRole(user.role) ? user.role : defaultRole}
    >
      <SelectTrigger
        aria-label={m.auth_admin_role_label({ name: user.name })}
        size="sm"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
