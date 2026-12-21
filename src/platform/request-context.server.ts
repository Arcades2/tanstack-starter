import { AsyncLocalStorage } from "node:async_hooks";

export function runWithRequestContext<T>(
  context: RequestContext,
  fn: () => T,
): T {
  return storage.run({ ...context }, fn);
}

export function setRequestUser(user: RequestUser) {
  const context = storage.getStore();
  if (context) {
    Object.assign(context, user);
  }
}

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

type RequestUser = {
  userId: string;
  impersonatorId?: string | undefined;
};

type RequestContext = { requestId: string } & Partial<RequestUser>;

const storage = new AsyncLocalStorage<RequestContext>();
