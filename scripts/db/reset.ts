// Drops and recreates the local database; `make reset` then replays every
// migration. Refuses any database but the compose one.
import pg from "pg";

const url = new URL(process.env.NETLIFY_DB_URL ?? "");
if (url.hostname !== "db") {
  throw new Error(
    `Refusing to reset a database outside compose: ${url.hostname}`,
  );
}
const database = url.pathname.slice(1);

url.pathname = "/postgres";
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
try {
  await client.query(`drop database if exists "${database}" with (force)`);
  await client.query(`create database "${database}"`);
} finally {
  await client.end();
}
