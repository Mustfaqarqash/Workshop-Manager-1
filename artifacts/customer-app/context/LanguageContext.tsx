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

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "ar" || stored === "en") {
        setLangState(stored as Lang);
        applyRTL(stored === "ar");
      }
    });
  }, []);

  const setLang = useCallback(async (next: Lang) => {
    await AsyncStorage.setItem(STORAGE_KEY, next);
    applyRTL(next === "ar");
    setLangState(next);
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.location.reload();
    }
  }, []);

  const isRTL = lang === "ar";
  const t = translations[lang];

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
    // safe on web
  }
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
