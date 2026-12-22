import { setTimeout } from "node:timers/promises";
import { purgeCache } from "@netlify/cache";
import { type RunInBackground, runInBackground } from "./background.server";
import { isDeployed } from "./env.server";
import { type Log, log } from "./logger.server";

export type PurgeCdnCache = () => void;

export const appCacheTag = "app";

export function createCachePurger(dependencies: {
  purgeTag: (tag: string) => Promise<void>;
  waitBeforeRetry: () => Promise<void>;
  background: RunInBackground;
  log: Log;
}): PurgeCdnCache {
  const purge = () => dependencies.purgeTag(appCacheTag);

  const purgeOrRetry = async () => {
    try {
      await purge();
    } catch {
      await dependencies.waitBeforeRetry();
      await purge();
    }
  };

  return () => {
    dependencies.background(
      purgeOrRetry().catch((error: unknown) =>
        dependencies.log.error("cache.purge_failed", error),
      ),
    );
  };
}

export const purgeCdnCache = createCachePurger({
  purgeTag: async (tag) => {
    if (isDeployed) {
      await purgeCache({ tags: [tag] });
    }
  },
  // Netlify refuses a third purge of a tag within 5 seconds.
  waitBeforeRetry: () => setTimeout(6000),
  background: runInBackground,
  log,
});
