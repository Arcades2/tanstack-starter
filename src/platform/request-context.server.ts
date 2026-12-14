import { AsyncLocalStorage } from "node:async_hooks";

export function runWithRequestContext<T>(
  context: RequestContext,
  fn: () => T,
): T {
  return storage.run({ ...context }, fn);
}

// Called once the session is known (authMiddleware), for the rest of the
// request.
export function setRequestUser(user: RequestUser) {
  const context = storage.getStore();
  if (context) {
    Object.assign(context, user);
  }
}

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

// What every log line of a request carries: ids only, never user input.
type RequestUser = {
  userId: string;
  impersonatorId?: string;
};

type RequestContext = { requestId: string } & Partial<RequestUser>;

const storage = new AsyncLocalStorage<RequestContext>();
