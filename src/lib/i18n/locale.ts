import languages from "../../../content/languages.json";

export { languages };
export type Locale = keyof typeof languages;

/** Constrain untrusted language values to supported locales with a predictable fallback. */
export function asLocale(value: unknown): Locale {
  return typeof value === "string" && Object.hasOwn(languages, value) ? value as Locale : "en";
}
