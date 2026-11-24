import { cookies } from "next/headers";
import { asLocale } from "./locale";
import { translator } from "./messages";

export async function getLocale() {
  return asLocale((await cookies()).get("portal_language")?.value);
}

export async function getTranslator() {
  return translator(await getLocale());
}
