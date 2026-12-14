import { setupServer } from "msw/node";
import { env } from "@/platform/env.server";
import { log } from "@/platform/logger.server";
import { type MockedApi, mockedApis } from "./apis";

// The Netlify deploy contexts that mock third-party APIs. Fail-closed: any
// other value, absent or unknown included, reaches the real APIs.
const mockedContexts: ReadonlyArray<string> = [
  "deploy-preview",
  "branch-deploy",
  "dev",
];

// Starts MSW with the handlers of the enabled APIs, when the deploy context
// allows it. Requests no handler answers reach the network.
export function startMocks({
  context = env.NETLIFY_CONTEXT,
  apis = mockedApis,
}: {
  context?: string;
  apis?: Record<string, MockedApi>;
} = {}) {
  if (context === undefined || !mockedContexts.includes(context)) {
    return;
  }
  const enabledApis = Object.entries(apis).filter(([, api]) => api.enabled);
  if (enabledApis.length === 0) {
    return;
  }

  const server = setupServer(...enabledApis.flatMap(([, api]) => api.handlers));
  server.listen({ onUnhandledFrame: "bypass" });
  log.info("mocks.started", { apis: enabledApis.map(([name]) => name) });
  return server;
}
