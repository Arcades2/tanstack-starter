import { eq } from "drizzle-orm";
import { HttpResponse, http } from "msw";
import { describe, expect, test } from "vitest";
import { createDatabase } from "@/platform/db/database.server";
import { user } from "@/platform/db/schema/auth";
import { mockServer } from "@/test/mock-server";

describe("createDatabase", () => {
  test("the serverless driver sends a query to Neon over HTTP and maps its rows", async () => {
    mockServer.use(
      http.post(neonQueryUrl, async ({ request }) => {
        const { params } = (await request.json()) as { params: Array<unknown> };
        return HttpResponse.json({
          command: "SELECT",
          rowCount: 1,
          fields: [
            { name: "name", dataTypeID: textOid },
            { name: "email_verified", dataTypeID: booleanOid },
            { name: "email", dataTypeID: textOid },
          ],
          rows: [["Ada Lovelace", "t", params[0]]],
        });
      }),
    );
    const db = createDatabase(
      `postgresql://user:password@ep-test.${neonHost}/app`,
      "serverless",
    );

    const rows = await db
      .select({
        name: user.name,
        emailVerified: user.emailVerified,
        email: user.email,
      })
      .from(user)
      .where(eq(user.email, "ada@example.com"));

    expect(rows).toEqual([
      { name: "Ada Lovelace", emailVerified: true, email: "ada@example.com" },
    ]);
  });
});

const neonHost = "example.com";
const neonQueryUrl = `https://api.${neonHost}/sql`;
const textOid = 25; // Postgres' type id of text
const booleanOid = 16; // Postgres' type id of boolean
