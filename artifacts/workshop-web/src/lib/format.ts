import i18n from "@/i18n";

export function dateLocale(lng?: string): string {
  const l = lng || i18n.resolvedLanguage || i18n.language || "en";
  return l === "ar" ? "ar" : "en-GB";
}

export function formatDate(
  value: string | number | Date | null | undefined,
  opts: Intl.DateTimeFormatOptions = {},
): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(dateLocale(), {
    numberingSystem: "latn",
    ...opts,
  });
}

export function formatDateTime(
  value: string | number | Date | null | undefined,
  opts: Intl.DateTimeFormatOptions = {},
): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(dateLocale(), {
    numberingSystem: "latn",
    ...opts,
  });
}
