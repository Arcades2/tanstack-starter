import { createSerializationAdapter } from "@tanstack/react-router";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";

export type AppErrorCode = GenericCode | BusinessCode;

// A business rule refused the action: the request was valid, the state of
// the data does not allow it.
const businessStatus = 409;

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly requestId: string | undefined;

  constructor(code: AppErrorCode, options?: { requestId?: string }) {
    super(code);
    this.name = "AppError";
    this.code = code;
    this.requestId = options?.requestId;
  }

  get status(): number {
    return isGenericCode(this.code)
      ? genericStatuses[this.code]
      : businessStatus;
  }
}

export const appErrorAdapter = createSerializationAdapter({
  key: "app-error",
  test: (value): value is AppError => value instanceof AppError,
  toSerializable: (error) => ({
    code: error.code,
    requestId: error.requestId,
  }),
  fromSerializable: ({ code, requestId }) => new AppError(code, { requestId }),
});

function isGenericCode(code: AppErrorCode): code is GenericCode {
  return Object.hasOwn(genericStatuses, code);
}

export function errorCode(error: unknown): AppErrorCode {
  return error instanceof AppError ? error.code : "INTERNAL";
}

export function errorMessage(error: unknown, locale?: Locale): string {
  const code = errorCode(error);
  const key = isGenericCode(code)
    ? (`ui_error_${code.toLowerCase()}` as `ui_error_${Lowercase<GenericCode>}`)
    : code;
  return m[key]({}, { locale });
}

const genericStatuses = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 422,
  INTERNAL: 500,
} as const;

type GenericCode = keyof typeof genericStatuses;

type BusinessCode = {
  [Key in keyof typeof m]: Key extends `ui_error_${string}`
    ? never
    : Key extends `${string}_error_${string}`
      ? (typeof m)[Key] extends () => string
        ? Key
        : never
      : never;
}[keyof typeof m];
