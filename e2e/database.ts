// The e2e database lives on the compose Postgres, next to the dev one, which
// the e2e build never touches.
// biome-ignore lint/style/noProcessEnv: where the compose runs Postgres, read by tests only.
const url = new URL(process.env.NETLIFY_DB_URL ?? "");
url.pathname = "/app_e2e";

export const e2eDatabaseUrl = url.toString();
