import { useLanguage } from "@/lib/language";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLanguage } = useLanguage();

  const base =
    "flex-1 px-2 py-1 text-xs font-bold rounded-sm transition-colors cursor-pointer text-center";
  const active = "bg-primary text-primary-foreground shadow-sm";
  const inactive =
    "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/60";

  return (
    <div
      className={`flex items-center gap-1 p-1 rounded-md bg-sidebar-accent/40 border border-sidebar-border/50 ${className}`}
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={`${base} ${lang === "en" ? active : inactive}`}
        aria-pressed={lang === "en"}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage("ar")}
        className={`${base} ${lang === "ar" ? active : inactive}`}
        aria-pressed={lang === "ar"}
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        ع
      </button>
    </div>
  );
}
