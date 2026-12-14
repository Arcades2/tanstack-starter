import type { AnyHandler } from "msw";

export type MockedApi = {
  enabled: boolean;
  handlers: Array<AnyHandler>;
};

export const mockedApis = {} satisfies Record<string, MockedApi>;
