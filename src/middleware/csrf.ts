import { createCsrfMiddleware } from "@tanstack/react-start";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

// Rejects a request that writes (a mutating server function, a server route's
// POST) when it comes from another site, by Sec-Fetch-Site, then Origin, then
// Referer. Reads stay open: a link from another site must load the page.
export const csrfMiddleware = createCsrfMiddleware({
  filter: ({ request }) => !safeMethods.has(request.method),
});
