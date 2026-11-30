// Checks that versions declared in two places agree: the Node of the
// Dockerfile image and of netlify.toml, and the Playwright image of
// docker-compose.yml and @playwright/test in package.json. Run by `make lint`.
import { readFileSync } from "node:fs";

interface VersionSource {
  file: string;
  pattern: RegExp;
}

interface Pair {
  name: string;
  left: VersionSource;
  right: VersionSource;
}

const pairs: Array<Pair> = [
  {
    name: "Node",
    left: { file: "Dockerfile", pattern: /^FROM node:(\d+\.\d+\.\d+)-/m },
    right: {
      file: "netlify.toml",
      pattern: /NODE_VERSION = "(\d+\.\d+\.\d+)"/,
    },
  },
  {
    name: "Playwright",
    left: {
      file: "docker-compose.yml",
      pattern: /image: mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-/,
    },
    right: {
      file: "package.json",
      pattern: /"@playwright\/test": "(\d+\.\d+\.\d+)"/,
    },
  },
];

const readVersion = ({ file, pattern }: VersionSource): string => {
  const version = pattern.exec(readFileSync(file, "utf8"))?.[1];
  if (version === undefined) {
    throw new Error(`${file}: no version matches ${pattern}`);
  }
  return version;
};

const mismatches = pairs.flatMap(({ name, left, right }) => {
  const leftVersion = readVersion(left);
  const rightVersion = readVersion(right);
  return leftVersion === rightVersion
    ? []
    : [
        `${name}: ${left.file} has ${leftVersion}, ${right.file} has ${rightVersion}`,
      ];
});

if (mismatches.length > 0) {
  process.stderr.write(`Versions differ:\n${mismatches.join("\n")}\n`);
  process.exitCode = 1;
}
