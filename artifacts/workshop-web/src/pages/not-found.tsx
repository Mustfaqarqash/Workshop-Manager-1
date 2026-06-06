import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Wrench, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const { t } = useTranslation(["auth", "common"]);
  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center p-6 bg-background relative overflow-hidden">
      {/* Decorative background lines */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05]">
        <div className="absolute top-0 left-1/4 w-px h-full bg-foreground"></div>
        <div className="absolute top-0 left-2/4 w-px h-full bg-foreground"></div>
        <div className="absolute top-0 left-3/4 w-px h-full bg-foreground"></div>
        <div className="absolute top-1/3 left-0 w-full h-px bg-foreground"></div>
        <div className="absolute top-2/3 left-0 w-full h-px bg-foreground"></div>
      </div>

      <Card className="w-full max-w-lg border-border/80 shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
        {/* Top industrial bar */}
        <div className="h-2 w-full bg-primary" />
        
        <CardContent className="p-8 md:p-12 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-8 border-4 border-background shadow-inner relative">
             <div className="absolute inset-0 rounded-full border border-border/50"></div>
             <SearchX className="h-8 w-8 text-muted-foreground" />
          </div>

          <div className="inline-flex items-center gap-2 bg-destructive/10 text-destructive border border-destructive/20 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest mb-4">
             <AlertTriangle className="w-3.5 h-3.5" />
             ERROR 404
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3 font-mono">
            {t("auth:notFoundTitle")}
          </h1>

          <p className="text-base text-muted-foreground font-medium mb-10 max-w-[280px] mx-auto">
            {t("auth:notFoundMessage", "The system path you requested does not exist or has been moved.")}
          </p>

          <Link href="/">
            <Button className="font-extrabold tracking-widest text-xs uppercase h-12 px-8 shadow-sm">
               <Wrench className="w-4 h-4 me-2" />
               Return to Dashboard
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
