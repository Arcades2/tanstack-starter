import type { AnyHandler } from "msw";

// A third-party API the app mocks outside production, and whether its
// handlers answer: turn `enabled` off to reach the real API from a preview.
export type MockedApi = {
  enabled: boolean;
  handlers: Array<AnyHandler>;
};

// One entry per mocked API, keyed by its name. The Core mocks none.
export const mockedApis = {} satisfies Record<string, MockedApi>;
