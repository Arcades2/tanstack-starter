# Queries decisions

Why the code does what its names cannot say, by file.

- `src/components/app-user-menu.tsx`: the user menu reads the session
  itself, so a new name shows as soon as it is saved.
- `src/domain/comments/mutations.ts`: `add` refreshes the comments only, though
  it dates the post's last comment: no page shows that date, and reading the
  post again after a refusal would replace the form, and the text in it, with
  the notice of a closed post.
