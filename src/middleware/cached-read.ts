import { createMiddleware } from "@tanstack/react-start";
import { getRequest, setResponseHeaders } from "@tanstack/react-start/server";
import { type CacheLifetime, optInHeaders } from "@/lib/cdn-cache";

export function cachedRead(lifetime: CacheLifetime) {
  return createMiddleware({ type: "function" }).server(
    ({ next, serverFnMeta }) =>
      optInOnSuccess(next, () => {
        const { pathname } = new URL(getRequest().url);
        if (pathname.endsWith(`/${serverFnMeta.id}`)) {
          setResponseHeaders(
            new Headers(optInHeaders({ kind: "read", lifetime })),
          );
        }
      }),
  );
}

export async function optInOnSuccess<T>(
  read: () => Promise<T>,
  optIn: () => void,
): Promise<T> {
  const result = await read();
  optIn();
  return result;
}
