import { describe, expect, test } from "vitest";
import { AppError, appErrorAdapter, errorMessage } from "@/lib/app-error";

describe("AppError", () => {
  test("answers with the HTTP status of its generic code", () => {
    expect(new AppError("UNAUTHENTICATED").status).toBe(401);
    expect(new AppError("FORBIDDEN").status).toBe(403);
    expect(new AppError("NOT_FOUND").status).toBe(404);
    expect(new AppError("VALIDATION").status).toBe(422);
    expect(new AppError("INTERNAL").status).toBe(500);
  });
});

describe("errorMessage", () => {
  test("reads the message of a generic code in the given locale", () => {
    expect(errorMessage(new AppError("FORBIDDEN"), "en")).toBe(
      "You do not have access to this.",
    );
    expect(errorMessage(new AppError("FORBIDDEN"), "fr")).toBe(
      "Vous n'avez pas accès à ceci.",
    );
  });

  test("says something went wrong for an error that is not an AppError", () => {
    expect(errorMessage(new TypeError("fetch failed"), "en")).toBe(
      "Something went wrong.",
    );
  });
});

describe("appErrorAdapter", () => {
  test("carries an AppError to the client with its code and request id", () => {
    const sent = new AppError("INTERNAL", { requestId: "req-1" });
    const received = appErrorAdapter.fromSerializable(
      appErrorAdapter.toSerializable(sent),
    );
    expect(received).toBeInstanceOf(AppError);
    expect(received.code).toBe("INTERNAL");
    expect(received.requestId).toBe("req-1");
  });

  test("handles AppErrors only", () => {
    expect(appErrorAdapter.test(new AppError("FORBIDDEN"))).toBe(true);
    expect(appErrorAdapter.test(new Error("FORBIDDEN"))).toBe(false);
  });
});
