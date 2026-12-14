import { getRequestHeaders } from "@tanstack/react-start/server";
import { APIError } from "better-auth/api";
import { auth } from "@/domain/auth/instance.server";
import type { Permissions } from "@/domain/auth/permissions";
import { AppError } from "@/lib/app-error";

// Whether the request's user holds the permissions, as better-auth decides
// it from the database, past the session cookie cache. A session revoked
// since the cookie was signed is UNAUTHENTICATED.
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
