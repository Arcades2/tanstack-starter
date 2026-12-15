# Forms decisions

Why the code does what its names cannot say, by file.

- `src/components/reset-password-form.tsx`: the form toasts before opening
  the sign-in page, which does not show that the password changed.
- `src/components/comment-form.tsx`: the field stays editable while the comment
  is sent, so it is emptied only if it still holds what was sent.
