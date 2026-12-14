import { createAuthClient } from "better-auth/client";

// The browser's better-auth client, on the app's own origin. Only api.ts
// imports it: pages use its mutationOptions.
export const authClient = createAuthClient();
