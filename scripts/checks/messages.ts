// Checks the message files of project.inlang: every key is flat snake_case
// with a prefix (`auth_sign_in_title`, `ui_theme_label`), and every locale has
// exactly the keys of the base locale. Run by `make lint`.
import { readFileSync } from "node:fs";

interface Settings {
  baseLocale: string;
  locales: Array<string>;
}

const settings = JSON.parse(
  readFileSync("project.inlang/settings.json", "utf8"),
) as Settings;

const keyPattern = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/;

const readKeys = (locale: string): Array<string> => {
  const messages = JSON.parse(
    readFileSync(`messages/${locale}.json`, "utf8"),
  ) as Record<string, unknown>;
  return Object.keys(messages).filter((key) => key !== "$schema");
};

const baseKeys = new Set(readKeys(settings.baseLocale));

const problems = settings.locales.flatMap((locale) => {
  const keys = readKeys(locale);
  const file = `messages/${locale}.json`;
  return [
    ...keys
      .filter((key) => !keyPattern.test(key))
      .map((key) => `${file}: ${key} is not <prefix>_<snake_case>`),
    ...keys
      .filter((key) => !baseKeys.has(key))
      .map((key) => `${file}: ${key} is not in the base locale`),
    ...[...baseKeys]
      .filter((key) => !keys.includes(key))
      .map((key) => `${file}: ${key} is missing`),
  ];
});

if (problems.length > 0) {
  process.stderr.write(
    `Messages are not consistent:\n${problems.join("\n")}\n`,
  );
  process.exitCode = 1;
}
