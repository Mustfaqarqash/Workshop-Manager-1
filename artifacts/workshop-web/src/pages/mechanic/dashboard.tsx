import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListWorkOrders } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Clock, Wrench, CheckCircle2, ChevronRight, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  under_inspection: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  awaiting_approval: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  in_repair: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800",
  ready_for_testing: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800",
  ready_for_delivery: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  delivered: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800/50 dark:text-zinc-400 dark:border-zinc-700/50",
  cancelled: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
};

export default function MechanicDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation(["mechanic", "common"]);
  
  const { data: workOrders, isLoading } = useListWorkOrders(
    { mechanicId: user?.id },
    { query: { queryKey: ["workOrders", { mechanicId: user?.id }] } }
  );

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium uppercase tracking-wider mb-2">
           <Wrench className="w-3.5 h-3.5 text-primary" />
           <span>{t("mechanic:portal")}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("mechanic:title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("mechanic:welcome", { name: user?.fullName })}</p>
      </div>

      <div className="space-y-4">
        
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse shadow-sm">
                <CardHeader className="py-4"><Skeleton className="h-6 w-1/3" /></CardHeader>
                <CardContent><Skeleton className="h-4 w-1/4" /></CardContent>
              </Card>
            ))}
          </div>
        ) : workOrders && workOrders.length > 0 ? (
          <div className="grid gap-3">
            {workOrders.map((wo) => {
              const isUrgent = wo.priority === 'urgent' || wo.priority === 'vip';
              return (
                <Link key={wo.id} href={`/mechanic/tasks/${wo.id}`}>
                  <Card className={`group cursor-pointer transition-all duration-200 hover:shadow-md border-s-4 ${isUrgent ? 'border-s-destructive shadow-sm' : 'border-s-primary/50 hover:border-s-primary shadow-sm'}`}>
                    <CardContent className="p-5 flex flex-col md:flex-row gap-5 md:items-center justify-between">
                      <div className="space-y-3 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-foreground group-hover:text-primary transition-colors">
                            {wo.orderNumber}
                          </span>
                          {isUrgent && (
                            <Badge variant="destructive" className="uppercase tracking-wider text-[9px] px-1.5 py-0 font-bold">
                              <AlertTriangle className="w-3 h-3 me-1" /> {t(`common:priority.${wo.priority}`)}
                            </Badge>
                          )}
                          <Badge 
                            variant="outline" 
                            className={`text-[10px] px-2 py-0.5 uppercase tracking-wider font-semibold border ${STATUS_COLORS[wo.status] ?? "bg-zinc-100"}`}
                          >
                            {t(`common:status.${wo.status}`)}
                          </Badge>
                        </div>
                        
                        <div className="bg-muted/50 p-3 rounded-md border border-border/50">
                          <h3 className="text-base font-bold capitalize">
                            {wo.vehicle?.type} {wo.vehicle?.subModel} <span className="text-muted-foreground font-normal text-sm">({wo.vehicle?.year})</span>
                          </h3>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="bg-background px-2 py-1 rounded shadow-sm font-mono text-xs font-bold border border-border">
                              {wo.vehicle?.plate}
                            </span>
                            <span className="text-xs text-muted-foreground flex items-center">
                              <Clock className="w-3 h-3 me-1" /> {formatDate(wo.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end shrink-0 ps-4">
                        <Button variant="secondary" className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors font-bold tracking-wide">
                          {t("mechanic:openTask")} <ChevronRight className="w-4 h-4 ms-1 rtl-mirror" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="bg-muted/30 border-dashed border-2 shadow-none">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center shadow-sm mb-4">
                 <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <h3 className="text-xl font-bold text-foreground">{t("mechanic:allCaughtUp")}</h3>
              <p className="text-muted-foreground text-sm max-w-[300px] mt-2">
                {t("mechanic:noAssignments")}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
