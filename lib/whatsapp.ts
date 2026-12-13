import { site } from "@/lib/site";

/** Digits only, including country code, for wa.me links. */
export const WHATSAPP_NUMBER = site.phone.replace(/\D/g, "");

export function whatsappHref(pagePath?: string) {
  const page = pagePath && pagePath !== "/" ? ` from ${pagePath}` : "";
  const text = `Hello CloudGen, I would like to know more about SmartPatrol${page}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
