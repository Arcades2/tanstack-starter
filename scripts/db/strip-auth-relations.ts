// better-auth's CLI writes Drizzle 0.x relations (`relations()` from
// "drizzle-orm"), which Drizzle 1.0 no longer exports. Its adapter does not
// need them, so `make db-generate` drops them from the generated schema.
import { readFileSync, writeFileSync } from "node:fs";

const file = "src/platform/db/schema/auth.ts";
const source = readFileSync(file, "utf8");

const relationsStart = source.search(
  /^export const \w+Relations = relations\(/m,
);
const rootImport = /^import \{([^}]*)\} from "drizzle-orm";\n/m;
const importMatch = source.match(rootImport);
if (relationsStart === -1 || !importMatch?.[1]?.includes("relations")) {
  throw new Error(
    `${file}: no Drizzle 0.x relations found; check what better-auth's CLI generates now.`,
  );
}

const names = importMatch[1]
  .split(",")
  .map((name) => name.trim())
  .filter((name) => name !== "" && name !== "relations");
const newImport =
  names.length > 0
    ? `import { ${names.join(", ")} } from "drizzle-orm";\n`
    : "";

writeFileSync(
  file,
  `${source.slice(0, relationsStart).replace(rootImport, newImport).trimEnd()}\n`,
);
