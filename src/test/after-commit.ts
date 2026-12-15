import type { AfterCommit } from "@/platform/db/transaction.server";

export function collectAfterCommit() {
  const effects: Array<Parameters<AfterCommit>[0]> = [];
  const afterCommit: AfterCommit = (effect) => {
    effects.push(effect);
  };
  const commit = () => Promise.all(effects.map((effect) => effect()));
  return { afterCommit, commit, effects };
}
