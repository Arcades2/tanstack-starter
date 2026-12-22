import { HttpResponse, http } from "msw";
import type { SetupServer } from "msw/node";
import { afterEach, describe, expect, test } from "vitest";
import { startMocks } from "@/mocks/start.server";

const pingUrl = "https://api.example.test/ping";

const apis = {
  ping: {
    enabled: true,
    handlers: [http.get(pingUrl, () => HttpResponse.json({ mocked: true }))],
  },
  geocoding: {
    enabled: false,
    handlers: [
      http.post("https://geocoding.example.test/search", () =>
        HttpResponse.json({ places: [] }),
      ),
    ],
  },
};

const started: Array<SetupServer> = [];

function start(context: string | undefined) {
  const server = startMocks({ context, apis });
  if (server) {
    started.push(server);
  }
  return server;
}

afterEach(() => {
  for (const server of started.splice(0)) {
    server.close();
  }
});

describe("startMocks", () => {
  test.each(["dev", "deploy-preview", "branch-deploy"])(
    "answers with the enabled handlers in %s",
    async (context) => {
      start(context);

      const response = await fetch(pingUrl);

      expect(await response.json()).toEqual({ mocked: true });
    },
  );

  test.each(["production", undefined, "", "Dev", "staging"])(
    "starts nothing in context %j",
    (context) => {
      expect(start(context)).toBeUndefined();
    },
  );

  test("leaves out the handlers of a disabled API", () => {
    const server = start("dev");

    expect(server?.listHandlers()).toHaveLength(1);
  });

  test("starts nothing when no API is enabled", () => {
    expect(
      startMocks({
        context: "dev",
        apis: { ping: { ...apis.ping, enabled: false } },
      }),
    ).toBeUndefined();
  });
});
