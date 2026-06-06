import { useState, useMemo, useEffect } from "react";
import { sarToJod } from "@/lib/currency";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListParts, useCreatePart, useUpdatePart, useDeletePart, getListPartsQueryKey,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  PackageSearch, Search, AlertTriangle, Plus, Edit, Trash2,
  ChevronUp, ChevronDown,
} from "lucide-react";

type SortDir = "asc" | "desc";

function SortTh({
  col, children, sortKey, sortDir, onSort, className = "",
}: {
  col: string; children: React.ReactNode; sortKey: string | null;
  sortDir: SortDir; onSort: (k: string) => void; className?: string;
}) {
  const active = sortKey === col;
  return (
    <th className={`px-4 py-3 font-medium ${className}`}>
      <button
        onClick={() => onSort(col)}
        className="flex items-center gap-1 hover:text-foreground transition-colors w-full group/sort"
      >
        <span className="flex-1 text-start">{children}</span>
        <span className={`transition-opacity ${active ? "opacity-100 text-primary" : "opacity-0 group-hover/sort:opacity-40"}`}>
          {active && sortDir === "desc"
            ? <ChevronDown className="w-3 h-3" />
            : <ChevronUp className="w-3 h-3" />}
        </span>
      </button>
    </th>
  );
}

type PartForm = {
  name: string; partNumber: string; brand: string;
  compatibleModels: string[]; buyPrice: string; sellPrice: string;
  quantityInStock: string; minStock: string; supplierInfo: string;
};

const EMPTY_FORM: PartForm = {
  name: "", partNumber: "", brand: "", compatibleModels: [],
  buyPrice: "", sellPrice: "", quantityInStock: "0", minStock: "5", supplierInfo: "",
};

const MODELS = ["vito", "sprinter", "atego"];

function PartDialog({
  open, onClose, part, onSaved,
}: {
  open: boolean; onClose: () => void; part: any | null; onSaved: () => void;
}) {
  const { t } = useTranslation(["inventory", "common"]);
  const { toast } = useToast();
  const isEdit = !!part;
  const [form, setForm] = useState<PartForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const createPart = useCreatePart();
  const updatePart = useUpdatePart();

  // Sync form when dialog opens
  useEffect(() => {
    if (!open) return;
    if (isEdit && part) {
      setForm({
        name: part.name ?? "",
        partNumber: part.partNumber ?? "",
        brand: part.brand ?? "",
        compatibleModels: part.compatibleModels ?? [],
        buyPrice: String(part.buyPrice ?? ""),
        sellPrice: String(part.sellPrice ?? ""),
        quantityInStock: String(part.quantityInStock ?? "0"),
        minStock: String(part.minStock ?? "5"),
        supplierInfo: part.supplierInfo ?? "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, part?.id]);

  const set = (k: keyof PartForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const toggleModel = (m: string) =>
    setForm((prev) => ({
      ...prev,
      compatibleModels: prev.compatibleModels.includes(m)
        ? prev.compatibleModels.filter((x) => x !== m)
        : [...prev.compatibleModels, m],
    }));

  const canSave = form.name.trim() && form.buyPrice && form.sellPrice;

  const handleSave = () => {
    if (!canSave) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      partNumber: form.partNumber.trim(),
      brand: form.brand.trim() || undefined,
      compatibleModels: form.compatibleModels.length ? form.compatibleModels : undefined,
      buyPrice: parseFloat(form.buyPrice),
      sellPrice: parseFloat(form.sellPrice),
      quantityInStock: parseInt(form.quantityInStock) || 0,
      minStock: parseInt(form.minStock) || 5,
      supplierInfo: form.supplierInfo.trim() || undefined,
    };

    if (isEdit) {
      updatePart.mutate(
        { id: part.id, data: payload },
        {
          onSuccess: () => { toast({ title: t("inventory:toast.updated") }); onSaved(); onClose(); },
          onError: () => toast({ title: t("inventory:toast.error"), variant: "destructive" }),
          onSettled: () => setSaving(false),
        }
      );
    } else {
      createPart.mutate(
        { data: payload as any },
        {
          onSuccess: () => { toast({ title: t("inventory:toast.created") }); onSaved(); onClose(); },
          onError: () => toast({ title: t("inventory:toast.error"), variant: "destructive" }),
          onSettled: () => setSaving(false),
        }
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("inventory:dialog.editTitle") : t("inventory:dialog.addTitle")}</DialogTitle>
          <DialogDescription className="sr-only">
            {isEdit ? t("inventory:dialog.editTitle") : t("inventory:dialog.addTitle")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 max-h-[65vh] overflow-y-auto px-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.name")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={set("name")}
                placeholder={t("inventory:dialog.namePlaceholder")}
                className="h-9 text-sm focus-visible:ring-1"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.partNumber")}
              </Label>
              <Input
                value={form.partNumber}
                onChange={set("partNumber")}
                placeholder={t("inventory:dialog.partNumberPlaceholder")}
                className="h-9 text-sm font-mono focus-visible:ring-1"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.brand")}
              </Label>
              <Input
                value={form.brand}
                onChange={set("brand")}
                placeholder={t("inventory:dialog.brandPlaceholder")}
                className="h-9 text-sm focus-visible:ring-1"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider">
              {t("inventory:dialog.compatibleModels")}
            </Label>
            <div className="flex gap-4">
              {MODELS.map((m) => (
                <label key={m} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={form.compatibleModels.includes(m)}
                    onCheckedChange={() => toggleModel(m)}
                    className="border-muted-foreground/40"
                  />
                  <span className="text-sm font-mono uppercase font-semibold tracking-wider">{m}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.buyPrice")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.buyPrice}
                onChange={set("buyPrice")}
                type="number"
                min="0"
                step="0.01"
                className="h-9 text-sm font-mono focus-visible:ring-1"
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.sellPrice")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.sellPrice}
                onChange={set("sellPrice")}
                type="number"
                min="0"
                step="0.01"
                className="h-9 text-sm font-mono focus-visible:ring-1"
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.quantityInStock")}
              </Label>
              <Input
                value={form.quantityInStock}
                onChange={set("quantityInStock")}
                type="number"
                min="0"
                className="h-9 text-sm font-mono focus-visible:ring-1"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider">
                {t("inventory:dialog.minStock")}
              </Label>
              <Input
                value={form.minStock}
                onChange={set("minStock")}
                type="number"
                min="0"
                className="h-9 text-sm font-mono focus-visible:ring-1"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider">
              {t("inventory:dialog.supplierInfo")}
            </Label>
            <Textarea
              value={form.supplierInfo}
              onChange={set("supplierInfo")}
              placeholder={t("inventory:dialog.supplierInfoPlaceholder")}
              className="text-sm resize-none focus-visible:ring-1"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t("common:actions.cancel")}
          </Button>
          <Button onClick={handleSave} disabled={!canSave || saving}>
            {saving ? t("common:actions.saving") : t("common:actions.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeletePartDialog({
  part, onClose, onDeleted,
}: {
  part: any | null; onClose: () => void; onDeleted: () => void;
}) {
  const { t } = useTranslation(["inventory", "common"]);
  const { toast } = useToast();
  const deletePart = useDeletePart();

  const handleDelete = () => {
    if (!part) return;
    deletePart.mutate(
      { id: part.id },
      {
        onSuccess: () => { toast({ title: t("inventory:toast.deleted") }); onDeleted(); onClose(); },
        onError: () => toast({ title: t("inventory:toast.deleteError"), variant: "destructive" }),
      }
    );
  };

  return (
    <AlertDialog open={!!part} onOpenChange={(v) => !v && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("inventory:delete.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("inventory:delete.description", { name: part?.name ?? "" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common:actions.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            disabled={deletePart.isPending}
          >
            {t("inventory:delete.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function Inventory() {
  const { t } = useTranslation(["inventory", "common"]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showLowStock, setShowLowStock] = useState(false);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPart, setEditPart] = useState<any | null>(null);
  const [deletePart, setDeletePart] = useState<any | null>(null);

  const { data: parts, isLoading } = useListParts({
    search,
    ...(showLowStock ? { lowStock: true } : {}),
    limit: 500,
  });

  function handleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  const sortedParts = useMemo(() => {
    if (!parts || !sortKey) return parts;
    return [...parts].sort((a: any, b: any) => {
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [parts, sortKey, sortDir]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListPartsQueryKey() });

  const openAdd = () => { setEditPart(null); setDialogOpen(true); };
  const openEdit = (p: any) => { setEditPart(p); setDialogOpen(true); };

  const sortProps = { sortKey, sortDir, onSort: handleSort };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("inventory:title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("inventory:subtitle")}</p>
        </div>
        <Button onClick={openAdd} className="font-bold tracking-wide shadow-sm">
          <Plus className="w-4 h-4 me-2" />
          {t("inventory:addPart")}
        </Button>
      </div>

      <div className="bg-card border border-border rounded-t-lg p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("inventory:searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-background h-9 text-sm focus-visible:ring-1 border-border/60 font-mono uppercase placeholder:normal-case"
          />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-background border border-border/60 px-4 h-9 rounded-md">
            <Checkbox
              id="low-stock"
              checked={showLowStock}
              onCheckedChange={(c) => setShowLowStock(!!c)}
              className="border-muted-foreground/50 data-[state=checked]:bg-destructive data-[state=checked]:border-destructive"
            />
            <label htmlFor="low-stock" className="text-xs font-semibold tracking-wider text-muted-foreground cursor-pointer whitespace-nowrap">
              {t("inventory:criticalStockOnly")}
            </label>
          </div>
          {parts && (
            <span className="text-xs font-semibold text-muted-foreground tracking-wider whitespace-nowrap">
              {t("inventory:results", { count: parts.length })}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 border border-t-0 border-border rounded-b-lg bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(10)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded" />)}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-start">
              <thead className="text-[11px] text-muted-foreground uppercase tracking-widest font-bold bg-muted/50 sticky top-0 z-10 backdrop-blur-sm border-b border-border">
                <tr>
                  <SortTh col="partNumber" className="w-40 border-e border-border/30" {...sortProps}>
                    {t("inventory:table.partCode")}
                  </SortTh>
                  <SortTh col="name" {...sortProps}>
                    {t("inventory:table.componentName")}
                  </SortTh>
                  <SortTh col="brand" className="w-32" {...sortProps}>
                    {t("inventory:table.brand")}
                  </SortTh>
                  <SortTh col="quantityInStock" className="w-28 text-end" {...sortProps}>
                    {t("inventory:table.stockLevel")}
                  </SortTh>
                  <SortTh col="buyPrice" className="w-32 text-end" {...sortProps}>
                    {t("inventory:table.cost")}
                  </SortTh>
                  <SortTh col="sellPrice" className="w-32 text-end" {...sortProps}>
                    {t("inventory:table.retail")}
                  </SortTh>
                  <SortTh col="profitMargin" className="w-24 text-end" {...sortProps}>
                    {t("inventory:table.margin")}
                  </SortTh>
                  <th className="px-4 py-3 w-24 text-end text-[11px] text-muted-foreground uppercase tracking-widest font-bold">
                    {t("inventory:table.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sortedParts?.map((part) => (
                  <tr
                    key={part.id}
                    className={`hover:bg-muted/40 transition-colors group ${part.isLowStock ? "bg-destructive/5 hover:bg-destructive/10" : ""}`}
                  >
                    <td className="px-4 py-3 font-mono font-bold tracking-widest text-xs border-e border-border/30 bg-background/20 group-hover:bg-transparent transition-colors">
                      {part.partNumber || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {part.isLowStock && <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />}
                        <span className="font-medium text-foreground">{part.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground font-medium uppercase text-xs">
                      {part.brand || "—"}
                    </td>
                    <td className="px-4 py-3 text-end bg-background/20 group-hover:bg-transparent transition-colors">
                      <div className="flex items-baseline justify-end gap-1 font-mono text-xs">
                        <span className={`font-bold ${part.isLowStock ? "text-destructive" : "text-foreground"}`}>
                          {part.quantityInStock}
                        </span>
                        <span className="text-muted-foreground/50">/</span>
                        <span className="text-muted-foreground">{part.minStock}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-end font-mono tabular-nums text-muted-foreground text-xs">
                      {sarToJod(Number(part.buyPrice)).toFixed(3)}
                    </td>
                    <td className="px-4 py-3 text-end font-mono tabular-nums font-bold text-foreground text-xs">
                      {sarToJod(Number(part.sellPrice)).toFixed(3)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-bold font-mono tracking-wider bg-primary/10 text-primary border-primary/20">
                        {Number(part.profitMargin ?? 0).toFixed(0)}%
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(part)}
                          title={t("common:actions.edit")}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeletePart(part)}
                          title={t("common:actions.delete")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(!sortedParts || sortedParts.length === 0) && (
                  <tr>
                    <td colSpan={8}>
                      <div className="flex flex-col items-center justify-center p-16 text-center">
                        <PackageSearch className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-base font-medium text-foreground">{t("inventory:empty.title")}</p>
                        <p className="text-sm text-muted-foreground mt-1">{t("inventory:empty.subtitle")}</p>
                        <Button onClick={openAdd} variant="outline" className="mt-4 text-xs font-semibold tracking-wide">
                          <Plus className="w-3.5 h-3.5 me-1.5" /> {t("inventory:addPart")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PartDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        part={editPart}
        onSaved={invalidate}
      />
      <DeletePartDialog
        part={deletePart}
        onClose={() => setDeletePart(null)}
        onDeleted={invalidate}
      />
    </div>
  );
}
