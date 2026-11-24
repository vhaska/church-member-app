"use server";

import { cookies } from "next/headers";
import { asLocale } from "../lib/i18n/locale";

export async function changeLanguage(formData: FormData) {
  (await cookies()).set("portal_language", asLocale(formData.get("language")), {
    path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365,
  });
}
