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
import { Users, Plus, Wrench, Briefcase, ChevronRight, Hash, Phone, Clock } from "lucide-react";

const AVAILABILITY_COLORS: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  busy: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  on_leave: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
};

export default function Staff() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { t } = useTranslation(["staff", "common"]);
  const { data: staff, isLoading } = useListStaff({});

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <div className="flex justify-between items-end border-b border-border/50 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("staff:title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("staff:subtitle")}</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setLocation("/admin/staff/new")} className="font-bold tracking-wide shadow-sm">
            <Plus className="w-4 h-4 me-2" />
            {t("staff:onboard")}
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="overflow-hidden shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="w-12 h-12 rounded-lg" />
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {staff?.map((member) => (
            <Card 
              key={member.id} 
              className="overflow-hidden flex flex-col hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group"
              onClick={() => setLocation(`/admin/staff/${member.id}`)}
            >
              <div className="absolute top-0 start-0 w-1 h-full bg-border group-hover:bg-primary transition-colors"></div>
              <CardHeader className="pb-3 pt-5 px-5">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-14 h-14 rounded-xl border border-border/60 shadow-sm">
                      <AvatarImage src={member.photoUrl || undefined} className="object-cover" />
                      <AvatarFallback className="bg-secondary text-secondary-foreground font-bold text-lg rounded-xl">
                        {member.fullName.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <h3 className="font-bold text-lg leading-tight text-foreground group-hover:text-primary transition-colors">{member.fullName}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-mono tracking-wider font-semibold uppercase text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          {t(`common:roles.${member.role}`)}
                        </span>
                        <Badge variant="outline" className={`text-[9px] px-1.5 py-0 uppercase tracking-widest font-bold border ${AVAILABILITY_COLORS[member.availability] ?? "bg-zinc-100"}`}>
                          {t(`staff:availability.${member.availability}`)}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 px-5 pb-5 space-y-4 text-sm mt-2">
                
                <div className="grid grid-cols-2 gap-y-4 border-t border-border/50 pt-4">
                  <div className="flex items-center gap-2">
                     <Wrench className="w-4 h-4 text-muted-foreground/60" />
                     <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("staff:card.spec")}</span>
                        <span className="font-medium capitalize text-xs">
                          {member.specialization ? t(`staff:specializations.${member.specialization}`) : t("staff:specializations.general")}
                        </span>
                     </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                     <ClipboardList className="w-4 h-4 text-muted-foreground/60" />
                     <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("staff:card.activeJobs")}</span>
                        <span className="font-medium font-mono text-xs">{member.activeOrderCount || 0}</span>
                     </div>
                  </div>

                  <div className="flex items-center gap-2">
                     <Phone className="w-4 h-4 text-muted-foreground/60" />
                     <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("staff:card.contact")}</span>
                        <span className="font-mono text-xs">{member.phone}</span>
                     </div>
                  </div>
                  
                  {user?.role === 'admin' && member.baseSalary && (
                     <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground/60" />
                        <div className="flex flex-col">
                           <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{t("staff:card.base")}</span>
                           <span className="font-mono text-xs tabular-nums font-medium">{t("common:currency")} {sarToJod(Number(member.baseSalary)).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                        </div>
                     </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {(!staff || staff.length === 0) && (
            <div className="col-span-full py-16 flex flex-col items-center justify-center border border-dashed rounded-lg bg-card">
              <Users className="w-12 h-12 mb-4 text-muted-foreground/30" />
              <p className="text-base font-medium text-foreground">{t("staff:empty")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DollarSign(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}
function ClipboardList(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  );
}
