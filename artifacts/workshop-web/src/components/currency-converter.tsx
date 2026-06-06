import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight, RefreshCw, Calculator } from "lucide-react";
import { sarToJod, jodToSar, SAR_TO_JOD } from "@/lib/currency";

interface CurrencyConverterProps {
  compact?: boolean;
  className?: string;
}

export function CurrencyConverter({ compact = false, className = "" }: CurrencyConverterProps) {
  const { t } = useTranslation();
  const [sarValue, setSarValue] = useState("1000");
  const [jodValue, setJodValue] = useState(() => sarToJod(1000).toFixed(3));

  const handleSarChange = useCallback((raw: string) => {
    setSarValue(raw);
    const n = parseFloat(raw);
    setJodValue(isNaN(n) ? "" : sarToJod(n).toFixed(3));
  }, []);

  const handleJodChange = useCallback((raw: string) => {
    setJodValue(raw);
    const n = parseFloat(raw);
    setSarValue(isNaN(n) ? "" : jodToSar(n).toFixed(2));
  }, []);

  const handleReset = () => {
    setSarValue("1000");
    setJodValue(sarToJod(1000).toFixed(3));
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="flex items-center gap-2 bg-background border border-border rounded-md px-3 h-10 shadow-sm focus-within:ring-1 focus-within:ring-primary focus-within:border-primary transition-all">
          <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest w-8 select-none">SAR</span>
          <Input
            value={sarValue}
            onChange={(e) => handleSarChange(e.target.value)}
            className="border-0 shadow-none p-0 h-auto w-20 font-mono text-sm font-bold focus-visible:ring-0 bg-transparent text-foreground placeholder:text-muted-foreground/50"
            type="number"
            min="0"
          />
        </div>
        <div className="w-6 h-6 rounded-full bg-muted/50 border border-border/50 flex items-center justify-center shrink-0">
          <ArrowLeftRight className="w-3 h-3 text-muted-foreground" />
        </div>
        <div className="flex items-center gap-2 bg-background border border-border rounded-md px-3 h-10 shadow-sm focus-within:ring-1 focus-within:ring-primary focus-within:border-primary transition-all">
          <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest w-8 select-none">JOD</span>
          <Input
            value={jodValue}
            onChange={(e) => handleJodChange(e.target.value)}
            className="border-0 shadow-none p-0 h-auto w-24 font-mono text-sm font-bold focus-visible:ring-0 bg-transparent text-foreground placeholder:text-muted-foreground/50"
            type="number"
            min="0"
          />
        </div>
      </div>
    );
  }

  return (
    <Card className={`shadow-md border-border/80 overflow-hidden ${className}`}>
      <CardHeader className="pb-4 bg-muted/30 border-b border-border/50">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center">
              <Calculator className="w-3.5 h-3.5 text-primary" />
            </div>
            {t("common:currencyConverter.title")}
          </CardTitle>
          <button
            onClick={handleReset}
            className="w-7 h-7 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={t("common:currencyConverter.reset")}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="p-5 space-y-4">
        <div className="space-y-1.5 group">
          <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex justify-between">
            <span>{t("common:currencyConverter.sar")}</span>
          </label>
          <div className="relative shadow-sm rounded-md transition-shadow group-focus-within:shadow-md group-focus-within:ring-1 group-focus-within:ring-primary">
            <span className="absolute start-3 top-1/2 -translate-y-1/2 text-sm font-extrabold text-muted-foreground font-mono select-none">﷼</span>
            <Input
              value={sarValue}
              onChange={(e) => handleSarChange(e.target.value)}
              className="ps-8 font-mono font-bold text-base h-11 bg-background border-border/80 focus-visible:ring-0 focus-visible:border-primary"
              type="number"
              min="0"
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 py-1">
          <div className="flex-1 h-px bg-border/80" />
          <div className="w-8 h-8 rounded-full border border-border bg-muted/50 flex items-center justify-center shrink-0 shadow-sm">
            <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
          <div className="flex-1 h-px bg-border/80" />
        </div>

        <div className="space-y-1.5 group">
          <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex justify-between">
            <span>{t("common:currencyConverter.jod")}</span>
          </label>
          <div className="relative shadow-sm rounded-md transition-shadow group-focus-within:shadow-md group-focus-within:ring-1 group-focus-within:ring-primary">
            <span className="absolute start-3 top-1/2 -translate-y-1/2 text-sm font-extrabold text-muted-foreground font-mono select-none">د.أ</span>
            <Input
              value={jodValue}
              onChange={(e) => handleJodChange(e.target.value)}
              className="ps-10 font-mono font-bold text-base h-11 bg-background border-border/80 focus-visible:ring-0 focus-visible:border-primary"
              type="number"
              min="0"
              placeholder="0.000"
            />
          </div>
        </div>

        <div className="pt-3 mt-2 border-t border-border/50 flex items-center justify-between">
          <Badge variant="secondary" className="text-[10px] font-mono font-bold px-2.5 py-1 tracking-wider bg-muted/80 text-muted-foreground">
            {t("common:currencyConverter.rate", { rate: SAR_TO_JOD.toFixed(4) })}
          </Badge>
          <span className="text-[9px] font-extrabold text-muted-foreground/60 uppercase tracking-widest">{t("common:currencyConverter.pegRate")}</span>
        </div>
      </CardContent>
    </Card>
  );
}
