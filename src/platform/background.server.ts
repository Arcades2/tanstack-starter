import { getContext } from "@netlify/functions";

export type RunInBackground = (task: Promise<unknown>) => void;

// Runs a task after the response is sent: Netlify keeps the function alive
// until it settles (within the function's 60 s). Outside a Netlify request
// (vite dev, tests) there is no context to wait on, so the task just runs.
// The task handles its own errors.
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
