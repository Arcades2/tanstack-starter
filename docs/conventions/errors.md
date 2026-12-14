# Errors

## Throw an `AppError` with a code; the Core maps it

Code that refuses an action throws `new AppError(code)` from `@/lib/app-error`
and nothing else: no status, no message. A code is either generic, with its
own behavior, or a business code that names what happened.

| Code              | Status | Read (page)           | Mutation               |
| ----------------- | ------ | --------------------- | ---------------------- |
| `UNAUTHENTICATED` | 401    | sign-in, then back    | sign-in, then back     |
| `FORBIDDEN`       | 403    | ErrorView, Back home  | toast                  |
| `NOT_FOUND`       | 404    | use `notFound()`      | toast (target is gone) |
| `VALIDATION`      | 422    | ErrorView, Retry      | toast                  |
| `INTERNAL`        | 500    | ErrorView, Retry, ref | toast                  |
| business code     | 409    | ErrorView, Retry      | toast                  |

A business code is the key of its message: `<feature>_error_<what>`, a
message with no parameter, in `messages/<locale>.json`. The message of a
generic code is `ui_error_<code>`. `errorMessage(error)` reads either.

Why: the code that refuses knows what happened, not how the page shows it.
The mapping lives in the Core only: status and message in
`src/lib/app-error.ts`, the page in `ErrorView`, the toast in the
`MutationCache`. A business code needs no registry: it exists once its
message does, a typo does not compile, and `make lint` fails if a locale
lacks it.

```ts
// messages/en.json: "posts_error_closed": "This post is closed to comments."
if (post.closedAt !== null) {
  throw new AppError("posts_error_closed");
}
```

Check: the `AppErrorCode` type; `scripts/checks/messages.ts` for the locales.

## A read that finds nothing throws `notFound()`

In a reader's caller (a server function or a loader), absence is
`notFound()` from `@tanstack/react-router`, which renders the 404 in the
current layout with status 404. `AppError("NOT_FOUND")` is for a mutation
whose target is gone.

A resource the user may not see (another author's draft) is absent:
`notFound()`, never `FORBIDDEN`. `FORBIDDEN` is for a whole area a
Permission refuses.

Why: telling "forbidden" from "missing" reveals that the resource exists.

```ts
const post = await getPost(db, data.postId);
if (post === null) {
  throw notFound();
}
```

## A page refused before it loads throws `pageError`

A `beforeLoad` or a loader that refuses a page throws
`pageError(code)` from `@/lib/page-error`: during SSR it sets the response
status to the code's (403 for `FORBIDDEN`), where a plain throw would answer
500.

Why: the router only knows 200, 404 and 500; `pageError` sets the status
with `setResponseStatus` on the server and does nothing in the browser.

```ts
// src/domain/auth/permissions.ts: requirePagePermission, which a page calls
if (!hasPermission(user, permissions)) {
  throw pageError("FORBIDDEN");
}
```

## Unexpected errors never reach the client

`errorMiddleware` (`src/middleware/errors.ts`, the `functionMiddleware` of
`src/start.ts`) runs around every server function. It lets `AppError`,
`redirect` and `notFound` through and logs `AppError` at `debug`. Anything
else is logged at `error` with its stack (`http.unexpected_error`) and
replaced by `AppError("INTERNAL")` carrying the request id, which the
ErrorView shows as the reference to quote. Never catch an error only to hide
it: let it reach the middleware.

Why: an error message can carry SQL, a path or user data; the request id
leads to the full log line instead.

This covers server functions only. A loader or a `beforeLoad` is isomorphic:
it reaches the server through server functions, never by itself, so keep
logic that can fail in them. An error thrown by the loader's own code is not
logged, and during SSR its message goes into the page's payload, as it would
reach the browser on a client navigation.

`appErrorAdapter`, registered in `src/start.ts`, carries the code and the
request id to the browser, so `error instanceof AppError` holds there.

## better-auth's refusals become an `AppError` in `mutations.ts`

The better-auth client returns its errors instead of throwing.
`domain/auth/mutations.ts` unwraps each result and throws `authAppError(error)`
(`domain/auth/errors.ts`): a wrong password is
`auth_error_invalid_credentials`, the rate limit (429) is
`auth_error_too_many_attempts`, an unknown code is `INTERNAL`. The toast of the
`MutationCache` shows it, like any mutation error. A new better-auth code the
UI must explain gets its `auth_error_*` message and its case there.

Google is the exception: better-auth sends the user back to the sign-in page
with `?error=<code>` in the URL, and the page shows
`googleSignInErrorMessage(error)` of `domain/auth/errors.ts` above its form, since no
mutation is left to fail.

Why: pages never see better-auth's English messages, and its errors follow
the same path as ours.

```ts
mutationFn: async (input) =>
  unwrap(await authClient.signIn.email({ ...input, callbackURL })),
```

## The UI shows errors through the ErrorView and toasts

A page that fails renders `ErrorView` (`src/components/error-view.tsx`), the
router's `defaultErrorComponent` and `defaultNotFoundComponent`, inside the
current layout; a URL that matches no route renders it in the public layout.
A failed mutation shows `errorMessage(error)` in a toast, from the
`MutationCache` of `src/router.tsx`. Never render an error's `message`.

Why: one place decides what each code looks like, in the user's locale.

## Decisions held by the code

What the code does that its names cannot say, by file.

- `src/components/error-view.tsx`: the one page shown when a page cannot
  render, the router's `defaultErrorComponent` and
  `defaultNotFoundComponent`, in the current layout. `UNAUTHENTICATED` sends
  the user to sign in; `NOT_FOUND` and `FORBIDDEN` send them home; anything
  else offers a retry and the request id to quote.
- `src/lib/app-error.ts`: the generic codes are those the Core reacts to,
  each with its own status and UI behavior; their message is
  `ui_error_<code>`. A business code names what happened
  (`posts_error_closed`) and is the key of its message, so it exists only
  once its message does, in every locale; that message takes no parameter.
