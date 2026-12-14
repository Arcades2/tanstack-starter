# Mocks decisions

Why the code does what its names cannot say, by file.

- `src/mocks/start.server.ts`: only listed Netlify deploy contexts mock
  third-party APIs. Fail-closed: any other value, absent or unknown
  included, reaches the real APIs.
