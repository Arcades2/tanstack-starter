import { createCsrfMiddleware } from "@tanstack/react-start";

export const csrfMiddleware = createCsrfMiddleware({
  filter: ({ request }) => !safeMethods.has(request.method),
});

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
