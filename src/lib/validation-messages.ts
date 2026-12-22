import "@valibot/i18n/fr";
import * as v from "valibot";
import { getLocale, isServer, type Locale } from "@/paraglide/runtime";

export function validationConfig(
  locale: Locale = getLocale(),
): v.Config<v.BaseIssue<unknown>> {
  return { lang: locale };
}

export function setBrowserValidationLocale() {
  if (!isServer) {
    v.setGlobalConfig({ lang: getLocale() });
  }
}
