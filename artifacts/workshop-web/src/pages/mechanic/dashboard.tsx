import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListWorkOrders } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Clock, Wrench, CheckCircle2, ChevronRight, AlertTriangle, AlertCircle, Cpu } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-600",
  under_inspection: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800",
  awaiting_approval: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800",
  in_repair: "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800",
  ready_for_testing: "bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-800",
  ready_for_delivery: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800",
  delivered: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-900/60 dark:text-zinc-500 dark:border-zinc-800",
  cancelled: "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800",
};

export default function MechanicDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation(["mechanic", "common"]);
  
  const { data: workOrders, isLoading } = useListWorkOrders(
    { mechanicId: user?.id },
    { query: { queryKey: ["workOrders", { mechanicId: user?.id }] } }
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary text-xs font-extrabold uppercase tracking-[0.2em] mb-3">
             <Cpu className="w-4 h-4" />
             <span>{t("mechanic:portal")}</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">{t("mechanic:title")}</h1>
          <p className="text-muted-foreground mt-2 text-base md:text-lg font-medium">{t("mechanic:welcome", { name: user?.fullName })}</p>
        </div>
        <div className="hidden md:flex bg-card border border-border shadow-sm rounded-lg p-4 items-center gap-4">
           <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Status</span>
              <div className="flex items-center gap-2 mt-1">
                 <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                 <span className="text-sm font-mono font-bold">ONLINE</span>
              </div>
           </div>
           <div className="w-px h-8 bg-border"></div>
           <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Tasks</span>
              <span className="text-lg font-mono font-extrabold leading-none mt-1">{workOrders?.length || 0}</span>
           </div>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse border-border/50 shadow-sm">
                <CardContent className="p-6 flex flex-col md:flex-row gap-6">
                  <div className="space-y-4 flex-1">
                    <div className="flex gap-2">
                       <Skeleton className="h-6 w-24" />
                       <Skeleton className="h-6 w-32" />
                    </div>
                    <Skeleton className="h-16 w-full" />
                  </div>
                  <Skeleton className="h-10 w-full md:w-32 self-end md:self-center" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : workOrders && workOrders.length > 0 ? (
          <div className="grid gap-4">
            {workOrders.map((wo, index) => {
              const isUrgent = wo.priority === 'urgent' || wo.priority === 'vip';
              return (
                <Link key={wo.id} href={`/mechanic/tasks/${wo.id}`}>
                  <Card 
                    className={`group cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${isUrgent ? 'border-s-[6px] border-s-destructive shadow-md bg-destructive/5' : 'border-s-[6px] border-s-primary/50 hover:border-s-primary shadow-sm bg-card'}`}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <CardContent className="p-0 flex flex-col md:flex-row">
                      <div className="p-5 md:p-6 flex-1 flex flex-col gap-4">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono text-lg font-extrabold text-foreground group-hover:text-primary transition-colors tracking-tight">
                            {wo.orderNumber}
                          </span>
                          {isUrgent && (
                            <Badge variant="destructive" className="uppercase tracking-widest text-[10px] px-2 py-0.5 font-extrabold shadow-sm">
                              <AlertTriangle className="w-3.5 h-3.5 me-1.5" /> {t(`common:priority.${wo.priority}`)}
                            </Badge>
                          )}
                          <Badge 
                            variant="outline" 
                            className={`text-[10px] px-2.5 py-0.5 uppercase tracking-widest font-bold border shadow-sm ${STATUS_COLORS[wo.status] ?? "bg-zinc-100"}`}
                          >
                            {t(`common:status.${wo.status}`)}
                          </Badge>
                        </div>
                        
                        <div className="bg-muted/40 p-4 rounded-md border border-border/60 group-hover:bg-muted/60 transition-colors">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                             <div>
                                <h3 className="text-lg font-extrabold capitalize text-foreground tracking-tight">
                                  {wo.vehicle?.type} {wo.vehicle?.subModel} <span className="text-muted-foreground font-semibold text-sm ms-1">({wo.vehicle?.year})</span>
                                </h3>
                                <div className="flex items-center gap-4 mt-3">
                                  <span className="bg-background px-3 py-1 rounded shadow-sm font-mono text-sm font-extrabold border border-border/80 text-foreground">
                                    {wo.vehicle?.plate}
                                  </span>
                                  <span className="text-xs font-mono font-medium text-muted-foreground flex items-center">
                                    <Clock className="w-3.5 h-3.5 me-1.5 opacity-70" /> {formatDate(wo.createdAt)}
                                  </span>
                                </div>
                             </div>
                             {(wo.serviceTypes && (wo.serviceTypes as string[]).length > 0) && (
                               <div className="flex flex-wrap gap-1.5 sm:max-w-[200px] justify-start sm:justify-end">
                                 {(wo.serviceTypes as string[]).map((s) => (
                                   <span key={s} className="text-[9px] uppercase tracking-widest font-bold bg-background border border-border px-2 py-1 rounded text-muted-foreground shadow-sm">
                                      {s.replace(/_/g, " ")}
                                   </span>
                                 ))}
                               </div>
                             )}
                          </div>
                        </div>
                      </div>

                      <div className="bg-muted/20 border-t md:border-t-0 md:border-s border-border p-5 md:p-6 flex items-center justify-center shrink-0 min-w-[180px] group-hover:bg-primary/5 transition-colors">
                        <Button className="w-full h-11 font-extrabold tracking-widest text-xs uppercase shadow-sm group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                          {t("mechanic:openTask")} <ChevronRight className="w-4 h-4 ms-2 rtl-mirror transition-transform group-hover:translate-x-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="bg-card border-dashed border-2 border-border/60 shadow-none animate-in fade-in duration-700">
            <CardContent className="flex flex-col items-center justify-center p-16 text-center">
              <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6 shadow-sm ring-1 ring-emerald-500/20">
                 <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <h3 className="text-2xl font-extrabold text-foreground tracking-tight">{t("mechanic:allCaughtUp")}</h3>
              <p className="text-muted-foreground text-base font-medium max-w-[350px] mt-3">
                {t("mechanic:noAssignments")}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
