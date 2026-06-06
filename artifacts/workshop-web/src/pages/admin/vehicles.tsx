import { useListVehicles } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Car, Search, Filter, Plus, ChevronRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Vehicles() {
  const { t } = useTranslation(["vehicles", "common"]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [, setLocation] = useLocation();
  
  const { data: vehicles, isLoading } = useListVehicles({
    search,
    ...(typeFilter !== "all" ? { type: typeFilter } : {}),
    limit: 50,
  });

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("vehicles:title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("vehicles:subtitle")}</p>
        </div>
        <Button onClick={() => setLocation("/admin/intake")} className="font-bold tracking-wide shadow-sm">
          <Plus className="w-4 h-4 me-2" />
          {t("vehicles:newIntake")}
        </Button>
      </div>

      {/* Integrated Toolbar */}
      <div className="bg-card border border-border rounded-t-lg p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder={t("vehicles:searchPlaceholder")} 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-background h-9 text-sm focus-visible:ring-1 border-border/60 font-mono"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px] h-9 text-xs font-semibold tracking-wider bg-background border-border/60">
              <Filter className="w-3.5 h-3.5 me-2 text-muted-foreground" />
              <SelectValue placeholder={t("vehicles:filterType")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs font-medium tracking-wide">{t("vehicles:allTypes")}</SelectItem>
              <SelectItem value="vito" className="text-xs font-medium tracking-wide">VITO</SelectItem>
              <SelectItem value="sprinter" className="text-xs font-medium tracking-wide">SPRINTER</SelectItem>
              <SelectItem value="atego" className="text-xs font-medium tracking-wide">ATEGO</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Table Container */}
      <div className="flex-1 border border-t-0 border-border rounded-b-lg bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(10)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded" />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-start">
              <thead className="text-xs text-muted-foreground uppercase tracking-wider font-semibold bg-muted/50 sticky top-0 z-10 backdrop-blur-sm border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-medium w-32">{t("vehicles:table.plate")}</th>
                  <th className="px-4 py-3 font-medium">{t("vehicles:table.typeModel")}</th>
                  <th className="px-4 py-3 font-medium">{t("vehicles:table.year")}</th>
                  <th className="px-4 py-3 font-medium">{t("vehicles:table.owner")}</th>
                  <th className="px-4 py-3 font-medium text-end">{t("vehicles:table.mileage")}</th>
                  <th className="px-4 py-3 font-medium text-end">{t("vehicles:table.lastService")}</th>
                  <th className="px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {vehicles?.map((vehicle) => (
                  <tr 
                    key={vehicle.id} 
                    onClick={() => setLocation(`/admin/vehicles/${vehicle.id}`)}
                    className="hover:bg-muted/50 transition-colors cursor-pointer group"
                  >
                    <td className="px-4 py-3 font-mono font-bold text-foreground group-hover:text-primary transition-colors text-base tracking-widest bg-background/50 border-e border-border/20 shadow-[inset_-1px_0_0_rgba(0,0,0,0.05)]">
                      {vehicle.plate}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 bg-secondary text-secondary-foreground rounded border border-border/50">
                          {vehicle.type}
                        </span>
                        <span className="text-sm font-medium">
                          {vehicle.subModel || t("vehicles:standard")}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground text-xs">
                      {vehicle.year}
                    </td>
                    <td className="px-4 py-3">
                      {vehicle.customer ? (
                        <span className="font-medium hover:text-primary transition-colors">
                          {vehicle.customer.fullName}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end font-mono text-muted-foreground tabular-nums text-xs">
                      {vehicle.currentMileage ? `${vehicle.currentMileage.toLocaleString()} ${t("vehicles:km")}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-end font-mono text-muted-foreground tabular-nums text-xs">
                      {vehicle.lastServiceDate ? formatDate(vehicle.lastServiceDate) : "—"}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors inline-block rtl-mirror" />
                    </td>
                  </tr>
                ))}
                {(!vehicles || vehicles.length === 0) && (
                  <tr>
                    <td colSpan={7}>
                      <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                        <Car className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-base font-medium text-foreground">{t("vehicles:empty.title")}</p>
                        <p className="text-sm text-muted-foreground mt-1">{t("vehicles:empty.subtitle")}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
