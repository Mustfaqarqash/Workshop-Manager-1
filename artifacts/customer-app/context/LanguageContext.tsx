import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { I18nManager, Platform } from "react-native";

import { type Lang, type Translations, translations } from "@/constants/translations";

const STORAGE_KEY = "workshopos_lang_v1";

type LanguageContextType = {
  lang: Lang;
  isRTL: boolean;
  t: Translations;
  setLang: (lang: Lang) => Promise<void>;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        const resolved = (stored === "ar" ? "ar" : "en") as Lang;
        setLangState(resolved);
        applyRTL(resolved === "ar");
      })
      .finally(() => setReady(true));
  }, []);

  const setLang = useCallback(async (next: Lang) => {
    await AsyncStorage.setItem(STORAGE_KEY, next);
    setLangState(next);
    const isAr = next === "ar";
    applyRTL(isAr);
    if (Platform.OS === "web") {
      window.location.reload();
    }
  }, []);

  const isRTL = lang === "ar";
  const t = translations[lang];

  if (!ready) return null;

  return (
    <LanguageContext.Provider value={{ lang, isRTL, t, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

function applyRTL(rtl: boolean) {
  try {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  } catch {
    // ignore on web
  }
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
