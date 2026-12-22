import { createAuthClient } from "better-auth/client";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  disableDefaultFetchPlugins: true,
  plugins: [adminClient()],
});
