import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListOilChanges,
  useCreateOilChange,
  useListVehicles,
  getListOilChangesQueryKey,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Droplets, Search, Plus, AlertTriangle, CheckCircle2, Clock } from "lucide-react";

type OilStatus = "ok" | "warning" | "overdue";

type OilChangeForm = {
  vehicleId: string;
  changeDate: string;
  mileageAtChange: string;
  nextChangeMileage: string;
  oilType: string;
  oilSpec: string;
  nextChangeDate: string;
};

const EMPTY_FORM: OilChangeForm = {
  vehicleId: "",
  changeDate: new Date().toISOString().slice(0, 10),
  mileageAtChange: "",
  nextChangeMileage: "",
  oilType: "",
  oilSpec: "",
  nextChangeDate: "",
};

function statusBadge(status: OilStatus | undefined, t: (k: string) => string) {
  if (!status) return null;
  if (status === "ok") {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-bold text-[10px] uppercase tracking-widest gap-1 px-2 py-0.5">
        <CheckCircle2 className="w-3 h-3" />
        {t("oilChanges:status.ok")}
      </Badge>
    );
  }
  if (status === "warning") {
    return (
      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 font-bold text-[10px] uppercase tracking-widest gap-1 px-2 py-0.5">
        <Clock className="w-3 h-3" />
        {t("oilChanges:status.warning")}
      </Badge>
    );
  }
  return (
    <Badge className="bg-destructive/15 text-destructive border-destructive/30 font-bold text-[10px] uppercase tracking-widest gap-1 px-2 py-0.5">
      <AlertTriangle className="w-3 h-3" />
      {t("oilChanges:status.overdue")}
    </Badge>
  );
}

function LogOilChangeDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation(["oilChanges", "common"]);
  const { toast } = useToast();
  const [form, setForm] = useState<OilChangeForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [vehicleSearch, setVehicleSearch] = useState("");

  const createOilChange = useCreateOilChange();
  const { data: vehicles = [] } = useListVehicles();

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY_FORM);
    setVehicleSearch("");
  }, [open]);

  const filteredVehicles = useMemo(() => {
    const q = vehicleSearch.toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) =>
        (v.plate ?? "").toLowerCase().includes(q) ||
        (v.type ?? "").toLowerCase().includes(q) ||
        (v.year?.toString() ?? "").includes(q)
    );
  }, [vehicles, vehicleSearch]);

  const set = (k: keyof OilChangeForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const canSave =
    form.vehicleId &&
    form.changeDate &&
    form.mileageAtChange &&
    form.nextChangeMileage;

  const handleSave = () => {
    if (!canSave) return;
    setSaving(true);
    createOilChange.mutate(
      {
        data: {
          vehicleId: parseInt(form.vehicleId, 10),
          changeDate: form.changeDate,
          mileageAtChange: parseInt(form.mileageAtChange, 10),
          nextChangeMileage: parseInt(form.nextChangeMileage, 10),
          oilType: form.oilType.trim() || undefined,
          oilSpec: form.oilSpec.trim() || undefined,
          nextChangeDate: form.nextChangeDate || undefined,
        },
      },
      {
        onSuccess: () => {
          toast({ title: t("oilChanges:toast.created") });
          onSaved();
          onClose();
        },
        onError: () =>
          toast({ title: t("oilChanges:toast.error"), variant: "destructive" }),
        onSettled: () => setSaving(false),
      }
    );
  };

  const selectedVehicle = vehicles.find((v) => String(v.id) === form.vehicleId);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg p-0 overflow-hidden bg-card border-border shadow-xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl font-extrabold">
                {t("oilChanges:dialog.title")}
              </DialogTitle>
              <DialogDescription className="text-sm font-medium mt-0.5">
                {t("oilChanges:dialog.description")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
          {/* Vehicle picker */}
          <div className="space-y-2">
            <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
              {t("oilChanges:dialog.vehicle")} <span className="text-destructive">*</span>
            </Label>
            <div className="border border-border rounded-md overflow-hidden bg-background">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60">
                <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <input
                  className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground/60"
                  placeholder={t("oilChanges:dialog.vehiclePlaceholder")}
                  value={vehicleSearch}
                  onChange={(e) => setVehicleSearch(e.target.value)}
                />
              </div>
              <div className="max-h-40 overflow-y-auto">
                {filteredVehicles.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-muted-foreground font-medium">
                    No vehicles found
                  </div>
                ) : (
                  filteredVehicles.map((v) => {
                    const isSelected = String(v.id) === form.vehicleId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, vehicleId: String(v.id) }))
                        }
                        className={`w-full text-start px-3 py-2 text-sm flex items-center gap-3 transition-colors ${
                          isSelected
                            ? "bg-primary/10 text-primary font-semibold"
                            : "hover:bg-muted/60 text-foreground"
                        }`}
                      >
                        <span className="font-mono font-bold tracking-wider uppercase text-xs px-1.5 py-0.5 rounded bg-muted/60 border border-border/60">
                          {v.plate}
                        </span>
                        <span className="capitalize text-muted-foreground font-medium">
                          {v.type} {v.year}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
            {selectedVehicle && (
              <p className="text-[11px] text-primary font-semibold">
                Selected: {selectedVehicle.plate} — {selectedVehicle.type} {selectedVehicle.year}
              </p>
            )}
          </div>

          {/* Change Date + Mileage at Change */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("oilChanges:dialog.changeDate")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="date"
                value={form.changeDate}
                onChange={set("changeDate")}
                className="h-10 text-sm font-medium bg-background focus-visible:ring-primary/50"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("oilChanges:dialog.mileageAtChange")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                value={form.mileageAtChange}
                onChange={set("mileageAtChange")}
                placeholder={t("oilChanges:dialog.mileagePlaceholder")}
                className="h-10 text-sm font-mono font-bold bg-background focus-visible:ring-primary/50"
              />
            </div>
          </div>

          {/* Next Change Mileage + Next Change Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("oilChanges:dialog.nextChangeMileage")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                value={form.nextChangeMileage}
                onChange={set("nextChangeMileage")}
                placeholder={t("oilChanges:dialog.nextChangeMileagePlaceholder")}
                className="h-10 text-sm font-mono font-bold bg-background focus-visible:ring-primary/50"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("oilChanges:dialog.nextChangeDate")}
              </Label>
              <Input
                type="date"
                value={form.nextChangeDate}
                onChange={set("nextChangeDate")}
                className="h-10 text-sm font-medium bg-background focus-visible:ring-primary/50"
              />
            </div>
          </div>

          {/* Oil Type + Oil Spec */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("oilChanges:dialog.oilType")}
              </Label>
              <Input
                value={form.oilType}
                onChange={set("oilType")}
                placeholder={t("oilChanges:dialog.oilTypePlaceholder")}
                className="h-10 text-sm font-medium bg-background focus-visible:ring-primary/50"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("oilChanges:dialog.oilSpec")}
              </Label>
              <Input
                value={form.oilSpec}
                onChange={set("oilSpec")}
                placeholder={t("oilChanges:dialog.oilSpecPlaceholder")}
                className="h-10 text-sm font-medium bg-background focus-visible:ring-primary/50"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 bg-muted/20 border-t border-border gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t("oilChanges:dialog.cancel")}
          </Button>
          <Button onClick={handleSave} disabled={!canSave || saving}>
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground animate-spin" />
                {t("common:saving")}
              </span>
            ) : (
              t("oilChanges:dialog.save")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function formatDate(d: string | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

export default function OilChanges() {
  const { t } = useTranslation(["oilChanges", "common"]);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: oilChanges = [], isLoading } = useListOilChanges();
  const { data: vehicles = [] } = useListVehicles();

  const vehicleMap = useMemo(() => {
    const m = new Map<number, (typeof vehicles)[0]>();
    vehicles.forEach((v) => m.set(v.id, v));
    return m;
  }, [vehicles]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return oilChanges;
    return oilChanges.filter((oc) => {
      const v = vehicleMap.get(oc.vehicleId);
      const plate = (v?.plate ?? "").toLowerCase();
      const type = (v?.type ?? "").toLowerCase();
      return plate.includes(q) || type.includes(q);
    });
  }, [oilChanges, vehicleMap, search]);

  const handleSaved = () => {
    queryClient.invalidateQueries({ queryKey: getListOilChangesQueryKey() });
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 shadow-sm border border-primary/20">
            <Droplets className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{t("oilChanges:title")}</h1>
            <p className="text-sm text-muted-foreground font-medium mt-0.5">{t("oilChanges:subtitle")}</p>
          </div>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="gap-2 font-bold shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t("oilChanges:logButton")}
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("oilChanges:search")}
          className="ps-9 h-10 text-sm bg-background border-border/60"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30">
                <th className="px-4 py-3 text-start text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.vehicle")}
                </th>
                <th className="px-4 py-3 text-start text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.date")}
                </th>
                <th className="px-4 py-3 text-end text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.mileage")}
                </th>
                <th className="px-4 py-3 text-end text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.nextMileage")}
                </th>
                <th className="px-4 py-3 text-end text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.kmRemaining")}
                </th>
                <th className="px-4 py-3 text-start text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.oilType")}
                </th>
                <th className="px-4 py-3 text-center text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  {t("oilChanges:columns.status")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton className="h-4 w-full rounded" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Droplets className="w-10 h-10 text-muted-foreground/20" />
                      <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                        {search ? t("oilChanges:emptyFiltered") : t("oilChanges:empty")}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((oc) => {
                  const vehicle = vehicleMap.get(oc.vehicleId);
                  const kmRemaining = (oc as any).kmRemaining as number | null | undefined;
                  const status = (oc as any).status as OilStatus | undefined;
                  const isOverdue = status === "overdue";

                  return (
                    <tr
                      key={oc.id}
                      className={`transition-colors ${
                        isOverdue
                          ? "bg-destructive/5 hover:bg-destructive/10"
                          : "hover:bg-muted/30"
                      }`}
                    >
                      {/* Vehicle */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono font-black text-[13px] tracking-wider uppercase">
                            {vehicle?.plate ?? "—"}
                          </span>
                          <span className="text-[11px] font-medium text-muted-foreground capitalize">
                            {vehicle?.type ?? ""} {vehicle?.year ?? ""}
                          </span>
                        </div>
                      </td>

                      {/* Change Date */}
                      <td className="px-4 py-3 font-medium text-foreground/80">
                        {formatDate(oc.changeDate)}
                      </td>

                      {/* Mileage at change */}
                      <td className="px-4 py-3 text-end font-mono font-bold text-sm">
                        {oc.mileageAtChange?.toLocaleString()}
                        <span className="text-[10px] font-bold text-muted-foreground ms-1">
                          {t("oilChanges:kmUnit")}
                        </span>
                      </td>

                      {/* Next change mileage */}
                      <td className="px-4 py-3 text-end font-mono font-bold text-sm">
                        {oc.nextChangeMileage?.toLocaleString()}
                        <span className="text-[10px] font-bold text-muted-foreground ms-1">
                          {t("oilChanges:kmUnit")}
                        </span>
                      </td>

                      {/* KM Remaining */}
                      <td className="px-4 py-3 text-end">
                        {kmRemaining != null ? (
                          <span
                            className={`font-mono font-black text-sm ${
                              kmRemaining < 0
                                ? "text-destructive"
                                : kmRemaining < 2000
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-foreground"
                            }`}
                          >
                            {kmRemaining < 0 ? "" : "+"}{kmRemaining.toLocaleString()}
                            <span className="text-[10px] font-bold text-muted-foreground ms-1">
                              {t("oilChanges:kmUnit")}
                            </span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Oil Type */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-foreground/90 text-sm">
                            {oc.oilType ?? <span className="text-muted-foreground text-[11px]">—</span>}
                          </span>
                          {oc.oilSpec && (
                            <span className="text-[10px] font-mono font-bold text-muted-foreground">
                              {oc.oilSpec}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 text-center">
                        {statusBadge(status, t)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Row count */}
        {!isLoading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border/40 bg-muted/10 text-[11px] font-semibold text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "record" : "records"}
            {search && oilChanges.length !== filtered.length && ` of ${oilChanges.length}`}
          </div>
        )}
      </div>

      <LogOilChangeDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
