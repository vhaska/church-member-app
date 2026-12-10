import { cookies } from "next/headers";
import { asLocale } from "./locale";
import { translator } from "./messages";

/** Read the language for the current request from the browser cookie. */
export async function getLocale() {
  return asLocale((await cookies()).get("portal_language")?.value);
}

/** Give server-rendered views a translator for the current request. */
export async function getTranslator() {
  return translator(await getLocale());
}
