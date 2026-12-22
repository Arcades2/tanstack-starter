# Components decisions

Why the code does what its names cannot say, by file.

- `src/components/post-article.tsx`: a post's paragraphs are the blocks of
  its text separated by a blank line.
- `src/lib/sidebar-cookie.ts`: the server renders the sidebar as the user
  left it, so it does not flash open then collapse; it is open until the
  user collapses it once. The cookie is the one `src/ui/sidebar.tsx` writes,
  named as upstream's `SIDEBAR_COOKIE_NAME`.
- `src/lib/theme.ts`: `parseTheme`, `resolveTheme`, `applyTheme` and
  `applyStoredTheme` also run in the inline script of `<head>`, serialized
  with `toString()`: they reference nothing outside themselves, and are
  passed as arguments, so minified names still match. The script runs before
  the first paint, so the page never flashes the wrong theme, and changes
  `<html>`'s class and style before hydration (`suppressHydrationWarning` in
  `__root.tsx`).
- `src/lib/theme.ts`: the theme store keeps one set of browser listeners for every subscriber,
  added with the first and removed with the last: another tab changes the
  theme (`storage`), or the OS switches while on system (`media`).
  `matchMedia` returns a new list on each call, so the store keeps the one it
  listens to. The server cannot read `localStorage`: it renders `system`, and
  the client re-renders with the stored theme after hydration.
- `src/components/comment-section.tsx`: a draft has no comments section; the
  session and the comments arrive after the post, in one `QueryBoundary`.
- `src/components/comment-section.tsx`: a closed post shows since when in place
  of the comment form. The forms below the notice show only what was being typed.
- `src/components/comment-form.tsx`, `src/components/post-close-button.tsx`: a
  form that holds text when someone else closes the post stays, without its
  submit button, so the text can be copied.
- `src/components/comment-list.tsx`: a pending comment is left out once the list
  has one by the same user with the same text: the two carry no common id.
