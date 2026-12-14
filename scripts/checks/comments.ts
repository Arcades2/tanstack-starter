import { globSync, readFileSync, writeFileSync } from "node:fs";
import { parseSync } from "oxc-parser";

const baselinePath = "scripts/checks/comments-baseline.json";

const sources = globSync([
  "src/**/*.{ts,tsx}",
  "e2e/**/*.ts",
  "scripts/**/*.ts",
])
  .filter(
    (path) =>
      !(
        path.startsWith("src/ui/") ||
        path.startsWith("src/paraglide/") ||
        path === "src/routeTree.gen.ts"
      ),
  )
  .sort();

const [, , mode] = process.argv;

if (mode === "--list") {
  for (const file of sources) {
    for (const comment of commentsOf(file)) {
      process.stdout.write(
        `${file}:${comment.line}\t${JSON.stringify(comment.text)}\n`,
      );
    }
  }
} else {
  const counts = Object.fromEntries(
    sources
      .map((file) => [file, commentsOf(file).length] as const)
      .filter(([, count]) => count > 0),
  );
  if (mode === "--update") {
    writeFileSync(baselinePath, `${JSON.stringify(counts, null, 2)}\n`);
  } else {
    checkAgainstBaseline(counts);
  }
}

function checkAgainstBaseline(counts: Record<string, number>) {
  const baseline = JSON.parse(readFileSync(baselinePath, "utf8")) as Record<
    string,
    number
  >;
  const grown = Object.entries(counts).filter(
    ([file, count]) => count > (baseline[file] ?? 0),
  );
  const shrunk = Object.entries(baseline).filter(
    ([file, count]) => (counts[file] ?? 0) < count,
  );
  for (const [file, count] of grown) {
    process.stderr.write(
      `${file}: ${count} comments, the baseline allows ${baseline[file] ?? 0}. Say it with names, types or tests, or in docs/conventions/ (docs/conventions/code.md).\n`,
    );
  }
  for (const [file] of shrunk) {
    process.stderr.write(
      `${file}: fewer comments than the baseline. Run \`node scripts/checks/comments.ts --update\` to lock the gain in.\n`,
    );
  }
  if (grown.length > 0 || shrunk.length > 0) {
    process.exitCode = 1;
  }
}

type Comment = { start: number; end: number; line: number; text: string };

function commentsOf(file: string): Array<Comment> {
  const text = readFileSync(file, "utf8");
  const { program, comments } = parseSync(file, text);
  const lineOf = (offset: number) =>
    text.slice(0, offset).split("\n").length - 1;
  const magicLines = new Set<number>();
  collectMagicLines(program, lineOf, magicLines);
  const blocks: Array<Comment> = [];
  for (const { type, value, start, end } of comments) {
    if (/^\s*(biome-ignore|@ts-|[@#]__PURE__)/.test(value)) {
      continue;
    }
    const previous = blocks.at(-1);
    if (
      type === "Line" &&
      previous !== undefined &&
      previous.text.startsWith("//") &&
      text.slice(previous.end, start).trim() === "" &&
      lineOf(start) === lineOf(previous.end) + 1
    ) {
      previous.end = end;
      previous.text = text.slice(previous.start, end);
    } else {
      blocks.push({
        start,
        end,
        line: lineOf(start) + 1,
        text: text.slice(start, end),
      });
    }
  }
  return blocks.filter(
    ({ start, end }) => !magicLines.has(targetLine(text, start, end, lineOf)),
  );
}

function targetLine(
  text: string,
  start: number,
  end: number,
  lineOf: (offset: number) => number,
): number {
  const before = text.slice(text.lastIndexOf("\n", start - 1) + 1, start);
  if (before.trim() !== "") {
    return lineOf(start);
  }
  const next = text.slice(end).search(/\S/);
  return lineOf(end + (next === -1 ? 0 : next));
}

function collectMagicLines(
  node: unknown,
  lineOf: (offset: number) => number,
  lines: Set<number>,
): void {
  if (Array.isArray(node)) {
    for (const child of node) {
      collectMagicLines(child, lineOf, lines);
    }
    return;
  }
  if (node === null || typeof node !== "object") {
    return;
  }
  const record = node as Record<string, unknown>;
  if (
    record.type === "Literal" &&
    typeof record.start === "number" &&
    (record.regex !== undefined ||
      (typeof record.value === "number" &&
        record.value !== 0 &&
        record.value !== 1))
  ) {
    lines.add(lineOf(record.start));
  }
  for (const [key, value] of Object.entries(record)) {
    if (key !== "parent") {
      collectMagicLines(value, lineOf, lines);
    }
  }
}
