# Mocks decisions

Why the code does what its names cannot say, by file.

- `src/mocks/start.server.ts`: only listed Netlify deploy contexts mock
  third-party APIs. Fail-closed: any other value, absent or unknown
  included, reaches the real APIs.
- `src/mocks/apis.ts`: the fictional spam check flags any text containing
  "casino", so a refusal can be seen locally and in the e2e tests.
- `src/platform/spam-check.server.ts`: part of the Example, though its path
  names neither a post nor a comment: `src/mocks/apis.ts`, a Core file, shares
  its URL. Remove both the file and its `mockedApis` entry with the Example.
