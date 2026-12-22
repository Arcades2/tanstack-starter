import { execFileSync } from "node:child_process";
import {
  existsSync,
  globSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";

const [, , appName = "", netlifySite = ""] = process.argv;

if (!(existsSync("docs/starter") && existsSync("src/domain/posts"))) {
  fail(
    "The Example is already gone: this repo is an app, nothing was changed.",
  );
}
if (!(slugPattern().test(appName) && slugPattern().test(netlifySite))) {
  fail(
    "Usage: make derive NAME=<app-name> SITE=<netlify-site>, both in kebab-case.",
  );
}

const edits = new Map<string, string>();

const pathsToRemove = [
  ...globSync(["src/**/*.*", "e2e/**/*.*"]).filter((path) =>
    examplePathPattern().test(path),
  ),
  ...globSync("netlify/database/migrations/*_example"),
  "src/platform/spam-check.server.ts",
  "src/test/platform/spam-check.server.test.ts",
  "scripts/db/example-data.ts",
  "tooling/biome/core-imports-no-example.grit",
  "docs/starter",
  "scripts/starter",
  ".github/workflows/starter.yml",
  ".github/rulesets/starter.json",
  ".github/release.yml",
];

detachExampleFromCore();
detachExampleFromDocs();
nameTheApp();

for (const path of pathsToRemove) {
  rmSync(path, { recursive: true });
}
for (const [path, text] of edits) {
  writeFileSync(path, text);
}
removeEmptyFolders();
execFileSync("pnpm", ["format"], { stdio: "inherit" });
process.stdout.write(`${appName} is derived. Next: verify.sh.\n`);

function detachExampleFromCore() {
  edit("src/components/app-nav.tsx", [
    [/ {2}\{\n {4}to: "\/my-posts",[\s\S]*?\n {2}\},\n/, ""],
    [", NewspaperIcon", ""],
  ]);
  edit("src/domain/auth/permissions.ts", [
    [/ {2}post: \[.*\],\n {2}comment: \[.*\],\n/, ""],
    [', comment: ["create"]', ""],
    [/ {4}post: \[.*\],\n {4}comment: \[.*\],\n/, ""],
  ]);
  edit("src/mocks/apis.ts", [
    [/import \{ .* \} from "msw";/, 'import type { AnyHandler } from "msw";'],
    [/import \{ spamCheckUrl \}.*\n/, ""],
    [/ {2}spamCheck: \{\n[\s\S]*?\n {2}\},\n/, ""],
    [/\nconst spamCheckLatencyMs = .*\n/, ""],
  ]);
  edit("scripts/db/dev-data.ts", [
    ['import { seedExampleData } from "./example-data";\n', ""],
    ["  await seedExampleData(admin.id);\n", ""],
    ["const { user: admin } = await auth", "await auth"],
  ]);
  for (const path of globSync("messages/*.json")) {
    const messages = Object.entries(
      JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>,
    ).filter(([key]) => !/^(posts|comments)_/.test(key));
    edits.set(
      path,
      `${JSON.stringify(Object.fromEntries(messages), null, 2)}\n`,
    );
  }
  edit("vitest.config.ts", [
    [", the spam check on src/test/mock-server.ts", ""],
    ['  "src/test/platform/spam-check.server.test.ts",\n', ""],
  ]);
  edit("Makefile", [
    [" rulesets derive\n", " rulesets\n"],
    [/\n# Turns the template into an app:[\s\S]*$/, ""],
  ]);
  edit("biome.jsonc", [
    [
      / {4}\/\/ The Core never imports the Example[\s\S]*?core-imports-no-example\.grit"\]\n {4}\},\n/,
      "",
    ],
  ]);
}

function detachExampleFromDocs() {
  edit("AGENTS.md", [
    [
      ", made-up users, and the Example's posts and comments",
      " and made-up users",
    ],
    [
      /imports reach siblings only,\n {2}and the Core never imports the Example/,
      "imports reach siblings\n  only",
    ],
    [/Before changing the database schema, or releasing:[\s\S]*?\n\n/, ""],
  ]);
  edit("docs/conventions/platform.md", [
    [
      /,\nmade-up users from `drizzle-seed`, and the Example's content: [\s\S]*?three comments,\s+the same/,
      "\nand made-up users from `drizzle-seed`, the same",
    ],
  ]);
  edit("docs/conventions/imports.md", [
    [/## The Core never imports the Example\n[\s\S]*?(?=\n## )\n/, ""],
  ]);
  edit("docs/conventions/tests.md", [
    [
      /, the SMTP mailer's test \(on\nMailpit\) and the spam check's \(on `mockServer`\) form/,
      " and the SMTP mailer's\ntest (on Mailpit) form",
    ],
  ]);
  edit("GLOSSARY.md", [
    [
      /^# .*\n\n.*\n/,
      `# ${appName}\n\nThe words this app's code and docs use.\n`,
    ],
    [/\n## Blog\n[\s\S]*?(?=\n## |$)/, ""],
  ]);
  for (const path of globSync("docs/decisions/*.md")) {
    const text = readFileSync(path, "utf8");
    const kept = text
      .split(/\n(?=- )/)
      .filter((entry) => !isAboutRemovedFile(entry));
    edits.set(path, `${kept.join("\n").trimEnd()}\n`);
  }
}

function nameTheApp() {
  const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
    version: string;
  };
  edit("package.json", [
    [/"name": ".*"/, `"name": "${appName}"`],
    [/"version": ".*"/, '"version": "0.1.0"'],
  ]);
  edit("AGENTS.md", [[/^# .*/, `# ${appName}`]]);
  edit("src/lib/site-config.ts", [[/name: ".*"/, `name: "${appName}"`]]);
  edit(".github/rulesets/main.json", [
    [
      /"netlify\/.*\/deploy-preview"/,
      `"netlify/${netlifySite}/deploy-preview"`,
    ],
  ]);
  edits.set("README.md", readme(manifest.version));
}

function readme(starterVersion: string): string {
  return `# ${appName}

Needs Docker, make and git. Run \`make dev\`, then open http://localhost:3000.
See \`AGENTS.md\` for the other commands and the conventions.

Created from [tanstack-starter v${starterVersion}](https://github.com/Arcades2/tanstack-starter/releases/tag/v${starterVersion}).
`;
}

function edit(path: string, changes: Array<[string | RegExp, string]>) {
  let text = edits.get(path) ?? readFileSync(path, "utf8");
  for (const [from, to] of changes) {
    const next = text.replace(from, () => to);
    if (next === text) {
      fail(
        `${path}: ${from} no longer matches, nothing was changed. Update scripts/starter/derive.ts.`,
      );
    }
    text = next;
  }
  edits.set(path, text);
}

function isAboutRemovedFile(entry: string): boolean {
  const path = /^- `([^`]+)`/.exec(entry)?.[1];
  return path !== undefined && pathsToRemove.includes(path);
}

function removeEmptyFolders() {
  for (const root of ["src", "e2e"]) {
    execFileSync("find", [root, "-type", "d", "-empty", "-delete"]);
  }
}

function examplePathPattern(): RegExp {
  return /[/-](posts?|comments?)([-./]|$)/;
}

function slugPattern(): RegExp {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/;
}

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}
