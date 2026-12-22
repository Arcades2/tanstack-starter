import { notFound, redirect } from "@tanstack/react-router";
import { describe, expect, test } from "vitest";
import { AppError } from "@/lib/app-error";
import { isExpectedError, scrubEvent } from "@/lib/error-reporting";

describe("isExpectedError", () => {
  test.each([
    ["an AppError", new AppError("FORBIDDEN")],
    ["a redirect", redirect({ to: "/" })],
    ["a notFound", notFound()],
  ])("%s is expected", (_name, error) => {
    expect(isExpectedError(error)).toBe(true);
  });

  test.each([
    ["an Error", new Error("boom")],
    ["nothing", undefined],
  ])("%s is not expected", (_name, error) => {
    expect(isExpectedError(error)).toBe(false);
  });
});

describe("scrubEvent", () => {
  test("drops the values of a failed query and every email address", () => {
    const event = scrubEvent({
      type: undefined,
      exception: {
        values: [
          {
            type: "Error",
            value:
              'Failed query: insert into "invoice" ("title") values ($1)\nparams: My secret\ntitle',
          },
          { type: "Error", value: "No mailbox for ada@example.com" },
        ],
      },
    });

    expect(event.exception?.values?.map(({ value }) => value)).toEqual([
      'Failed query: insert into "invoice" ("title") values ($1)\nparams: [redacted]',
      "No mailbox for [redacted]",
    ]);
  });

  test("keeps the page's path without its query string or hash", () => {
    const event = scrubEvent({
      type: undefined,
      request: {
        url: "https://example.com/reset-password?token=abc#top",
        query_string: "token=abc",
      },
    });

    expect(event.request).toEqual({
      url: "https://example.com/reset-password",
    });
  });

  test("drops the query string of a stack frame's file", () => {
    const event = scrubEvent({
      type: undefined,
      exception: {
        values: [
          {
            type: "Error",
            value: "boom",
            stacktrace: {
              frames: [
                {
                  filename: "https://example.com/reset-password?token=abc",
                  lineno: 18,
                },
              ],
            },
          },
        ],
      },
    });

    expect(event.exception?.values?.[0]?.stacktrace?.frames).toEqual([
      { filename: "https://example.com/reset-password", lineno: 18 },
    ]);
  });

  test("drops the value a database error quotes, not the names it quotes", () => {
    const event = scrubEvent({
      type: undefined,
      exception: {
        values: [
          { value: 'invalid input syntax for type uuid: "My secret"' },
          {
            value:
              'duplicate key value violates unique constraint "invoice_pk"',
          },
        ],
      },
    });

    expect(event.exception?.values?.map(({ value }) => value)).toEqual([
      'invalid input syntax for type uuid: "[redacted]"',
      'duplicate key value violates unique constraint "invoice_pk"',
    ]);
  });

  test("drops the copy of a thrown object", () => {
    const event = scrubEvent({
      type: undefined,
      extra: { __serialized__: { title: "My secret" } },
    });

    expect(event).not.toHaveProperty("extra");
  });
});
