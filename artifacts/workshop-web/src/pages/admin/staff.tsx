import { useListStaff } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/lib/auth";
import { sarToJod } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Wrench, Briefcase, Phone, DollarSign as DollarIcon, ClipboardList as JobIcon, Activity } from "lucide-react";

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-0",
  busy: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-0",
  on_leave: "bg-red-500/10 text-red-700 dark:text-red-400 border-0",
};

export default function Staff() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { t } = useTranslation(["staff", "common"]);
  const { data: staff, isLoading } = useListStaff({});

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border/50 pb-6 shrink-0">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">{t("staff:title")}</h1>
          <p className="text-muted-foreground text-sm font-medium">{t("staff:subtitle")}</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setLocation("/admin/staff/new")} className="font-bold tracking-wide shadow-sm active:scale-95 transition-transform">
            <Plus className="w-4 h-4 me-2" />
            {t("staff:onboard")}
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="overflow-hidden shadow-sm animate-pulse" style={{ animationDelay: `${i * 100}ms` }}>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="w-16 h-16 rounded-xl" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {staff?.map((member, i) => (
            <Card 
              key={member.id} 
              className="overflow-hidden flex flex-col border border-border shadow-sm hover:border-primary/50 hover:shadow-md transition-all cursor-pointer group relative animate-in fade-in zoom-in-95 duration-300 fill-mode-both"
              onClick={() => setLocation(`/admin/staff/${member.id}`)}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="absolute top-0 start-0 w-1.5 h-full bg-secondary group-hover:bg-primary transition-colors z-10" />
              <CardHeader className="pb-4 pt-6 px-6">
                <div className="flex items-start gap-4">
                  <Avatar className="w-16 h-16 rounded-xl border border-border/80 shadow-sm group-hover:scale-105 transition-transform bg-background relative z-0">
                    <AvatarImage src={member.photoUrl || undefined} className="object-cover" />
                    <AvatarFallback className="bg-muted text-muted-foreground font-extrabold text-xl rounded-xl">
                      {member.fullName.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col flex-1 min-w-0 pt-1">
                    <h3 className="font-extrabold text-lg leading-tight text-foreground group-hover:text-primary transition-colors truncate">{member.fullName}</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-[10px] font-mono tracking-widest font-bold uppercase text-secondary-foreground bg-secondary px-1.5 py-0.5 rounded-sm">
                        {t(`common:roles.${member.role}`)}
                      </span>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 uppercase tracking-widest font-bold ${AVAILABILITY_COLORS[member.availability] ?? "bg-muted text-muted-foreground"}`}>
                        {t(`staff:availability.${member.availability}`)}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 px-6 pb-6 space-y-4 text-sm mt-2">
                <div className="grid grid-cols-2 gap-3 bg-muted/30 p-3 rounded-lg border border-border/50">
                  <div className="flex items-center gap-2.5">
                     <div className="w-7 h-7 rounded bg-background flex items-center justify-center shrink-0 border border-border/50 text-muted-foreground group-hover:text-primary transition-colors">
                       <Wrench className="w-3.5 h-3.5" />
                     </div>
                     <div className="flex flex-col min-w-0">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:card.spec")}</span>
                        <span className="font-semibold text-foreground capitalize text-xs truncate">
                          {member.specialization ? t(`staff:specializations.${member.specialization}`) : t("staff:specializations.general")}
                        </span>
                     </div>
                  </div>
                  
                  <div className="flex items-center gap-2.5">
                     <div className="w-7 h-7 rounded bg-background flex items-center justify-center shrink-0 border border-border/50 text-muted-foreground group-hover:text-primary transition-colors">
                       <Activity className="w-3.5 h-3.5" />
                     </div>
                     <div className="flex flex-col min-w-0">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:card.activeJobs")}</span>
                        <span className="font-bold font-mono text-xs text-foreground">{member.activeOrderCount || 0}</span>
                     </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                     <div className="w-7 h-7 rounded bg-background flex items-center justify-center shrink-0 border border-border/50 text-muted-foreground group-hover:text-primary transition-colors">
                       <Phone className="w-3.5 h-3.5" />
                     </div>
                     <div className="flex flex-col min-w-0">
                        <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:card.contact")}</span>
                        <span className="font-mono font-medium text-xs text-foreground truncate">{member.phone}</span>
                     </div>
                  </div>
                  
                  {user?.role === 'admin' && member.baseSalary && (
                     <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded bg-background flex items-center justify-center shrink-0 border border-border/50 text-muted-foreground group-hover:text-primary transition-colors">
                          <DollarIcon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex flex-col min-w-0">
                           <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{t("staff:card.base")}</span>
                           <span className="font-mono text-[11px] tabular-nums font-bold text-foreground truncate">
                             {t("common:currency")} {sarToJod(Number(member.baseSalary)).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                           </span>
                        </div>
                     </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {(!staff || staff.length === 0) && (
            <div className="col-span-full py-24 flex flex-col items-center justify-center border border-dashed border-border rounded-xl bg-card/50">
              <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <p className="text-lg font-bold text-foreground">{t("staff:empty")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
