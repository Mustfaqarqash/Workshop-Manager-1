import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight, RefreshCw } from "lucide-react";
import { sarToJod, jodToSar, SAR_TO_JOD } from "@/lib/currency";

interface CurrencyConverterProps {
  compact?: boolean;
  className?: string;
}

export function CurrencyConverter({ compact = false, className = "" }: CurrencyConverterProps) {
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
        <div className="flex items-center gap-1.5 bg-background border border-border/60 rounded-md px-3 h-9">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider w-8">SAR</span>
          <Input
            value={sarValue}
            onChange={(e) => handleSarChange(e.target.value)}
            className="border-0 shadow-none p-0 h-auto w-20 font-mono text-sm focus-visible:ring-0 bg-transparent"
            type="number"
            min="0"
          />
        </div>
        <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <div className="flex items-center gap-1.5 bg-background border border-border/60 rounded-md px-3 h-9">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider w-8">JOD</span>
          <Input
            value={jodValue}
            onChange={(e) => handleJodChange(e.target.value)}
            className="border-0 shadow-none p-0 h-auto w-24 font-mono text-sm focus-visible:ring-0 bg-transparent"
            type="number"
            min="0"
          />
        </div>
      </div>
    );
  }

  return (
    <Card className={`shadow-sm ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <ArrowLeftRight className="w-3.5 h-3.5 text-primary" />
            Currency Converter
          </CardTitle>
          <button
            onClick={handleReset}
            className="text-muted-foreground hover:text-foreground transition-colors"
            title="Reset"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Saudi Riyal (SAR)
          </label>
          <div className="relative">
            <span className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground font-mono">﷼</span>
            <Input
              value={sarValue}
              onChange={(e) => handleSarChange(e.target.value)}
              className="ps-7 font-mono text-sm h-9 bg-background border-border/60 focus-visible:ring-1"
              type="number"
              min="0"
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border/50" />
          <div className="w-7 h-7 rounded-full border border-border/60 bg-primary/5 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-3 h-3 text-primary" />
          </div>
          <div className="flex-1 h-px bg-border/50" />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Jordanian Dinar (JOD)
          </label>
          <div className="relative">
            <span className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground font-mono">د.أ</span>
            <Input
              value={jodValue}
              onChange={(e) => handleJodChange(e.target.value)}
              className="ps-7 font-mono text-sm h-9 bg-background border-border/60 focus-visible:ring-1"
              type="number"
              min="0"
              placeholder="0.000"
            />
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between">
          <Badge variant="outline" className="text-[10px] font-mono px-2 py-0.5 border-border/60 text-muted-foreground">
            1 SAR = {SAR_TO_JOD.toFixed(4)} JOD
          </Badge>
          <span className="text-[9px] text-muted-foreground/60 uppercase tracking-wider">Reference Rate</span>
        </div>
      </CardContent>
    </Card>
  );
}
