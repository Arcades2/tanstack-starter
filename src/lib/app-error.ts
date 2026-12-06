import { createSerializationAdapter } from "@tanstack/react-router";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";

// The codes the Core reacts to: each one has its own status and its own
// behavior in the UI. Their message is `ui_error_<code>`.
const genericStatuses = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 422,
  INTERNAL: 500,
} as const;

type GenericCode = keyof typeof genericStatuses;

// A business code names what happened (`posts_error_closed`): it is the key
// of its message, so it exists only once its message does, in every locale.
// Its message takes no parameter.
type BusinessCode = {
  [Key in keyof typeof m]: Key extends `ui_error_${string}`
    ? never
    : Key extends `${string}_error_${string}`
      ? (typeof m)[Key] extends () => string
        ? Key
        : never
      : never;
}[keyof typeof m];

export type AppErrorCode = GenericCode | BusinessCode;

// A business rule refused the action: the request was valid, the state of
// the data does not allow it.
const businessStatus = 409;

// An error the user may see. Anything else thrown on the server reaches the
// client as AppError("INTERNAL").
export class AppError extends Error {
  readonly code: AppErrorCode;
  // Set on INTERNAL: the reference the user can quote to find the logs.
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

// Registered in src/start.ts, so `instanceof AppError` holds in the browser.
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

// The code of any error: an error that is not an AppError is INTERNAL.
export function errorCode(error: unknown): AppErrorCode {
  return error instanceof AppError ? error.code : "INTERNAL";
}

// What to tell the user about any error, in the current locale unless given.
export function errorMessage(error: unknown, locale?: Locale): string {
  const code = errorCode(error);
  const key = isGenericCode(code)
    ? (`ui_error_${code.toLowerCase()}` as `ui_error_${Lowercase<GenericCode>}`)
    : code;
  return m[key]({}, { locale });
}
