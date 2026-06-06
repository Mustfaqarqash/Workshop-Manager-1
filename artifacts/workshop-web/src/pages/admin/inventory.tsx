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
  ChevronUp, ChevronDown, Package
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
    <th className={`px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wider text-[11px] ${className}`}>
      <button
        onClick={() => onSort(col)}
        className="flex items-center gap-1 hover:text-foreground transition-colors w-full group/sort focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
      >
        <span className="flex-1 text-start">{children}</span>
        <span className={`transition-all duration-200 ${active ? "opacity-100 text-primary" : "opacity-0 group-hover/sort:opacity-40"}`}>
          {active && sortDir === "desc"
            ? <ChevronDown className="w-3.5 h-3.5" />
            : <ChevronUp className="w-3.5 h-3.5" />}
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
      <DialogContent className="max-w-lg sm:max-w-[600px] p-0 overflow-hidden bg-card border-border shadow-xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl font-extrabold">{isEdit ? t("inventory:dialog.editTitle") : t("inventory:dialog.addTitle")}</DialogTitle>
              <DialogDescription className="text-sm font-medium mt-0.5">
                {t("inventory:subtitle")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6 max-h-[65vh] overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2 space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("inventory:dialog.name")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={set("name")}
                placeholder={t("inventory:dialog.namePlaceholder")}
                className="h-10 text-sm font-medium focus-visible:ring-primary/50 bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("inventory:dialog.partNumber")}
              </Label>
              <Input
                value={form.partNumber}
                onChange={set("partNumber")}
                placeholder={t("inventory:dialog.partNumberPlaceholder")}
                className="h-10 text-sm font-mono font-bold focus-visible:ring-primary/50 bg-background uppercase placeholder:normal-case"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("inventory:dialog.brand")}
              </Label>
              <Input
                value={form.brand}
                onChange={set("brand")}
                placeholder={t("inventory:dialog.brandPlaceholder")}
                className="h-10 text-sm font-medium focus-visible:ring-primary/50 bg-background"
              />
            </div>
          </div>

          <div className="space-y-3 bg-muted/30 p-4 rounded-lg border border-border/50">
            <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
              {t("inventory:dialog.compatibleModels")}
            </Label>
            <div className="flex flex-wrap gap-4">
              {MODELS.map((m) => (
                <label key={m} className="flex items-center gap-2 cursor-pointer group">
                  <Checkbox
                    checked={form.compatibleModels.includes(m)}
                    onCheckedChange={() => toggleModel(m)}
                    className="border-muted-foreground/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary transition-colors"
                  />
                  <span className="text-sm font-mono font-bold uppercase tracking-widest text-foreground group-hover:text-primary transition-colors">{m}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("inventory:dialog.buyPrice")} <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-muted-foreground">SAR</span>
                <Input
                  value={form.buyPrice}
                  onChange={set("buyPrice")}
                  type="number" min="0" step="0.01"
                  className="h-10 text-sm font-mono font-bold focus-visible:ring-primary/50 bg-background ps-12"
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("inventory:dialog.sellPrice")} <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute start-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-muted-foreground">SAR</span>
                <Input
                  value={form.sellPrice}
                  onChange={set("sellPrice")}
                  type="number" min="0" step="0.01"
                  className="h-10 text-sm font-mono font-bold focus-visible:ring-primary/50 bg-background ps-12"
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {t("inventory:dialog.quantityInStock")}
              </Label>
              <Input
                value={form.quantityInStock}
                onChange={set("quantityInStock")}
                type="number" min="0"
                className="h-10 text-sm font-mono font-bold focus-visible:ring-primary/50 bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center justify-between">
                {t("inventory:dialog.minStock")}
                <span className="text-muted-foreground/50 lowercase tracking-normal font-medium ml-2 text-[10px]">(Alert threshold)</span>
              </Label>
              <Input
                value={form.minStock}
                onChange={set("minStock")}
                type="number" min="0"
                className="h-10 text-sm font-mono font-bold focus-visible:ring-primary/50 bg-background"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
              {t("inventory:dialog.supplierInfo")}
            </Label>
            <Textarea
              value={form.supplierInfo}
              onChange={set("supplierInfo")}
              placeholder={t("inventory:dialog.supplierInfoPlaceholder")}
              className="text-sm font-medium resize-none focus-visible:ring-primary/50 bg-background min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter className="p-4 bg-muted/30 border-t border-border gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={saving} className="font-bold tracking-wide">
            {t("common:actions.cancel")}
          </Button>
          <Button onClick={handleSave} disabled={!canSave || saving} className="font-bold tracking-wide min-w-[120px]">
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
      <AlertDialogContent className="border-border shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-extrabold text-destructive flex items-center gap-2">
             <AlertTriangle className="w-5 h-5" />
             {t("inventory:delete.title")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm font-medium text-foreground/80 mt-2">
            {t("inventory:delete.description", { name: part?.name ?? "" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-6">
          <AlertDialogCancel className="font-bold tracking-wide">{t("common:actions.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold tracking-wide shadow-sm"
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
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">{t("inventory:title")}</h1>
          <p className="text-muted-foreground text-sm font-medium">{t("inventory:subtitle")}</p>
        </div>
        <Button onClick={openAdd} className="font-bold tracking-wide shadow-sm active:scale-95 transition-transform">
          <Plus className="w-4 h-4 me-2" />
          {t("inventory:addPart")}
        </Button>
      </div>

      <div className="bg-card border border-border rounded-t-xl p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md group">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            placeholder={t("inventory:searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9 bg-muted/50 h-9 text-sm focus-visible:ring-1 border-transparent focus-visible:border-primary font-mono uppercase placeholder:normal-case transition-all"
          />
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-2 bg-muted/50 border border-transparent hover:border-border/50 px-3.5 h-9 rounded-md transition-all cursor-pointer" onClick={() => setShowLowStock(!showLowStock)}>
            <Checkbox
              id="low-stock-btn"
              checked={showLowStock}
              onCheckedChange={(c) => setShowLowStock(!!c)}
              className="border-muted-foreground/50 data-[state=checked]:bg-destructive data-[state=checked]:border-destructive"
              onClick={(e) => e.stopPropagation()}
            />
            <label htmlFor="low-stock-btn" className="text-xs font-bold tracking-wide text-foreground cursor-pointer whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
              {t("inventory:criticalStockOnly")}
            </label>
          </div>
          {parts && (
            <div className="font-mono text-xs font-semibold text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md border border-border/50">
              {t("inventory:results", { count: parts.length })}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 border border-t-0 border-border rounded-b-xl bg-card overflow-hidden flex flex-col shadow-sm relative -mt-6 pt-6">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(10)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-md animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />)}
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-muted/50 sticky top-0 z-10 backdrop-blur-md border-b border-border shadow-sm">
                <tr>
                  <SortTh col="partNumber" className="w-40 ps-6 border-e border-border/30" {...sortProps}>
                    {t("inventory:table.partCode")}
                  </SortTh>
                  <SortTh col="name" className="ps-6" {...sortProps}>
                    {t("inventory:table.componentName")}
                  </SortTh>
                  <SortTh col="brand" className="w-32" {...sortProps}>
                    {t("inventory:table.brand")}
                  </SortTh>
                  <SortTh col="quantityInStock" className="w-32 text-end" {...sortProps}>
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
                  <th className="px-4 py-2.5 w-24 text-end text-[11px] text-muted-foreground uppercase tracking-widest font-semibold pe-6">
                    {t("inventory:table.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {sortedParts?.map((part, i) => (
                  <tr
                    key={part.id}
                    className={`group transition-colors animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both ${
                      part.isLowStock 
                        ? "bg-destructive/5 hover:bg-destructive/10 border-s-2 border-s-destructive" 
                        : "hover:bg-muted/50 border-s-2 border-s-transparent"
                    }`}
                    style={{ animationDelay: `${i * 20}ms` }}
                  >
                    <td className="px-4 py-3.5 ps-6 font-mono font-bold tracking-widest text-xs border-e border-border/30 bg-background/20 group-hover:bg-transparent transition-colors group-hover:text-primary">
                      {part.partNumber || "—"}
                    </td>
                    <td className="px-4 py-3.5 ps-6">
                      <div className="flex items-center gap-2.5">
                        {part.isLowStock && (
                          <div className="w-6 h-6 rounded bg-destructive/10 flex items-center justify-center shrink-0" title="Low stock alert">
                            <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                          </div>
                        )}
                        <span className="font-bold text-foreground">{part.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                      {part.brand || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-end bg-background/20 group-hover:bg-transparent transition-colors">
                      <div className="flex items-baseline justify-end gap-1.5 font-mono text-xs">
                        <span className={`font-extrabold text-sm ${part.isLowStock ? "text-destructive" : "text-foreground"}`}>
                          {part.quantityInStock}
                        </span>
                        <span className="text-muted-foreground/30">/</span>
                        <span className="text-muted-foreground font-medium">{part.minStock}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono tabular-nums text-muted-foreground text-xs font-medium">
                      {sarToJod(Number(part.buyPrice)).toFixed(3)}
                    </td>
                    <td className="px-4 py-3.5 text-end font-mono tabular-nums font-extrabold text-foreground text-sm">
                      {sarToJod(Number(part.sellPrice)).toFixed(3)}
                    </td>
                    <td className="px-4 py-3.5 text-end">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 font-extrabold font-mono tracking-widest bg-primary/10 text-primary border-primary/20 shadow-sm">
                        {Number(part.profitMargin ?? 0).toFixed(0)}%
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-end pe-6">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
                          onClick={() => openEdit(part)}
                          title={t("common:actions.edit")}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeletePart(part)}
                          title={t("common:actions.delete")}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(!sortedParts || sortedParts.length === 0) && (
                  <tr>
                    <td colSpan={8} className="h-64">
                      <div className="flex flex-col items-center justify-center h-full text-center animate-in zoom-in-95 duration-500">
                        <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                          <PackageSearch className="w-8 h-8 text-muted-foreground/50" />
                        </div>
                        <p className="text-lg font-bold text-foreground">{t("inventory:empty.title")}</p>
                        <p className="text-sm font-medium text-muted-foreground mt-1 max-w-sm">{t("inventory:empty.subtitle")}</p>
                        <Button onClick={openAdd} variant="outline" className="mt-6 font-bold tracking-wide bg-background shadow-sm hover:bg-muted">
                          <Plus className="w-4 h-4 me-2" /> {t("inventory:addPart")}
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
