import { createAuthClient } from "better-auth/client";

// The browser's better-auth client, on the app's own origin. Only
// mutations.ts imports it: pages use authMutations.
//
// Without its default fetch plugins: their redirect plugin reloads the page
// on `window.location` whenever an answer says `redirect: true`, which an
// email sign-in does as soon as it carries a callbackURL. The router then
// navigates and the reload lands on top, losing `?redirect=`. Pages navigate
// with the router; mutations.ts leaves the app itself where it must (Google).
export const authClient = createAuthClient({
  disableDefaultFetchPlugins: true,
});
