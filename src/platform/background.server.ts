import { getContext } from "@netlify/functions";

export type RunInBackground = (task: Promise<unknown>) => void;

export const runInBackground: RunInBackground = (task) => {
  netlifyWaitUntil()?.(task);
};

function netlifyWaitUntil() {
  try {
    return getContext().waitUntil;
  } catch {
    return;
  }
}
