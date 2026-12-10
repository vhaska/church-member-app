"use server";

import { cookies } from "next/headers";
import { asLocale } from "../lib/i18n/locale";

/** Persist the language choice so subsequent server-rendered pages use the same locale. */
export async function changeLanguage(formData: FormData) {
  (await cookies()).set("portal_language", asLocale(formData.get("language")), {
    path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365,
  });
}
