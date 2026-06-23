import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import enCommon from "./locales/en/common";
import arCommon from "./locales/ar/common";
import enNav from "./locales/en/nav";
import arNav from "./locales/ar/nav";
import enAuth from "./locales/en/auth";
import arAuth from "./locales/ar/auth";
import enDashboard from "./locales/en/dashboard";
import arDashboard from "./locales/ar/dashboard";
import enIntake from "./locales/en/intake";
import arIntake from "./locales/ar/intake";
import enWorkOrders from "./locales/en/workOrders";
import arWorkOrders from "./locales/ar/workOrders";
import enCustomers from "./locales/en/customers";
import arCustomers from "./locales/ar/customers";
import enVehicles from "./locales/en/vehicles";
import arVehicles from "./locales/ar/vehicles";
import enInventory from "./locales/en/inventory";
import arInventory from "./locales/ar/inventory";
import enStaff from "./locales/en/staff";
import arStaff from "./locales/ar/staff";
import enInvoice from "./locales/en/invoice";
import arInvoice from "./locales/ar/invoice";
import enReports from "./locales/en/reports";
import arReports from "./locales/ar/reports";
import enMechanic from "./locales/en/mechanic";
import arMechanic from "./locales/ar/mechanic";
import enOilChanges from "./locales/en/oilChanges";
import arOilChanges from "./locales/ar/oilChanges";

export const RTL_LANGUAGES = ["ar"];
export const SUPPORTED_LANGUAGES = ["en", "ar"] as const;
export const STORAGE_KEY = "workshopos.lang";

export const resources = {
  en: {
    common: enCommon,
    nav: enNav,
    auth: enAuth,
    dashboard: enDashboard,
    intake: enIntake,
    workOrders: enWorkOrders,
    customers: enCustomers,
    vehicles: enVehicles,
    inventory: enInventory,
    staff: enStaff,
    invoice: enInvoice,
    reports: enReports,
    mechanic: enMechanic,
    oilChanges: enOilChanges,
  },
  ar: {
    common: arCommon,
    nav: arNav,
    auth: arAuth,
    dashboard: arDashboard,
    intake: arIntake,
    workOrders: arWorkOrders,
    customers: arCustomers,
    vehicles: arVehicles,
    inventory: arInventory,
    staff: arStaff,
    invoice: arInvoice,
    reports: arReports,
    mechanic: arMechanic,
    oilChanges: arOilChanges,
  },
} as const;

export const NAMESPACES = Object.keys(resources.en);

export function applyDirection(lng: string) {
  const dir = RTL_LANGUAGES.includes(lng) ? "rtl" : "ltr";
  if (typeof document !== "undefined") {
    document.documentElement.dir = dir;
    document.documentElement.lang = lng;
  }
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    supportedLngs: SUPPORTED_LANGUAGES as unknown as string[],
    defaultNS: "common",
    ns: NAMESPACES,
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: STORAGE_KEY,
    },
  });

applyDirection(i18n.resolvedLanguage || i18n.language || "en");
i18n.on("languageChanged", (lng) => applyDirection(lng));

export default i18n;
