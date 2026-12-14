import { getRequestHeaders } from "@tanstack/react-start/server";
import { APIError } from "better-auth/api";
import { auth } from "@/domain/auth/instance.server";
import type { Permissions } from "@/domain/auth/permissions";
import { AppError } from "@/lib/app-error";

export async function userHasPermission(
  permissions: Permissions,
): Promise<boolean> {
  try {
    const { success } = await auth.api.userHasPermission({
      headers: getRequestHeaders(),
      body: { permissions },
    });
    return success;
  } catch (error) {
    if (error instanceof APIError && error.status === "UNAUTHORIZED") {
      throw new AppError("UNAUTHENTICATED");
    }
    throw error;
  }
}
