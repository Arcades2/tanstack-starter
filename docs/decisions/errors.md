# Errors decisions

Why the code does what its names cannot say, by file.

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
