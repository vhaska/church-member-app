import type { Locale } from "./locale";
import { interfaceContent } from "./interface-content";
import ids from "./message-ids.json";

const messageIds: Record<string, string> = ids;

/** Resolve interface labels and interpolate values for the active locale. */
export function translator(locale: Locale) {
  return (message: string, variables: Record<string, string | number> = {}) => {
    const key = Object.hasOwn(messageIds, message) ? messageIds[message] : undefined;
    const template = key ? interfaceContent(locale, key) : message;
    return template.replace(/\{(\w+)\}/g, (original, name) => Object.hasOwn(variables, name) ? String(variables[name]) : original);
  };
}
