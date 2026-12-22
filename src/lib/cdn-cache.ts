export type CacheLifetime = "until-edited" | "until-midnight";

export type CacheOptIn =
  | { kind: "page"; lifetime: CacheLifetime; search: Array<string> }
  | { kind: "read"; lifetime: CacheLifetime };

export function cachedPage(
  lifetime: CacheLifetime,
  { search = [] }: { search?: Array<string> } = {},
) {
  return () => optInHeaders({ kind: "page", lifetime, search });
}

export function optInHeaders(optIn: CacheOptIn): Record<string, string> {
  return { [optInHeader]: JSON.stringify(optIn) };
}

export function readOptIn(headers: Headers): CacheOptIn | null {
  const value = headers.get(optInHeader);
  return value === null ? null : (JSON.parse(value) as CacheOptIn);
}

export const optInHeader = "X-Cdn-Cache-Opt-In";
