import { useTranslation } from "react-i18next";
import { RTL_LANGUAGES } from "@/i18n";

export function useLanguage() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language || "en";
  const isRTL = RTL_LANGUAGES.includes(lang);
  const dir: "rtl" | "ltr" = isRTL ? "rtl" : "ltr";

  const setLanguage = (lng: string) => {
    void i18n.changeLanguage(lng);
  };

  const toggle = () => {
    void i18n.changeLanguage(lang === "ar" ? "en" : "ar");
  };

  return { lang, dir, isRTL, setLanguage, toggle };
}
