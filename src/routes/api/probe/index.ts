import { createFileRoute } from "@tanstack/react-router";
import { runInBackground } from "@/platform/background.server";
import { log } from "@/platform/logger.server";

export const Route = createFileRoute("/api/probe/")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const params = new URL(request.url).searchParams;
        const kind = params.get("kind");
        const error = new Error(
          `Sentry test error ${kind} ${params.get("id")}`,
        );
        if (kind === "throw") {
          throw error;
        }
        if (kind === "log") {
          log.error("probe.error_logged", error);
        }
        if (kind === "after") {
          runInBackground(
            new Promise((resolve) => setTimeout(resolve, 300)).then(() =>
              log.error("probe.after_logged", error),
            ),
          );
        }
        return Response.json({ kind });
      },
    },
  },
});
