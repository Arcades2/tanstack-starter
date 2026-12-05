# Middleware

## Global request middlewares are declared in `src/start.ts`

A middleware that runs on every request (logging, headers) lives in
`src/middleware/`, one per file, and is listed in `requestMiddleware` of
`src/start.ts`. Order matters: `requestLoggingMiddleware` comes first, so
everything after it logs with the request id.

Why: one list shows everything a request goes through.

```ts
export const startInstance = createStart(() => ({
  requestMiddleware: [requestLoggingMiddleware, noindexMiddleware],
}));
```
