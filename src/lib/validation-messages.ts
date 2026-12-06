// Registers Valibot's French messages; a new locale adds its import here.
import "@valibot/i18n/fr";
import * as v from "valibot";
import { getLocale, isServer, type Locale } from "@/paraglide/runtime";

// Valibot writes its own issues (invalid email, too short…) in the language
// of the config it parses with. On the server, pass this config to every
// parse: one process serves requests in several locales, so the language
// cannot be global there.
export function validationConfig(
  locale: Locale = getLocale(),
): v.Config<v.BaseIssue<unknown>> {
  return { lang: locale };
}

// In the browser, a page has one locale (changing it reloads the page), so it
// becomes Valibot's global language: forms validate through Standard Schema,
// which passes no config.
export function setBrowserValidationLocale() {
  if (!isServer) {
    v.setGlobalConfig({ lang: getLocale() });
  }
}
