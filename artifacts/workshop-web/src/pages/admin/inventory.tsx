import { useListParts, useCreatePart, useUpdatePart } from "@workspace/api-client-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PackageSearch, Search, AlertTriangle, Plus, Edit, Filter, TrendingUp } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

export default function Inventory() {
  const [search, setSearch] = useState("");
  const [showLowStock, setShowLowStock] = useState(false);
  
  const { data: parts, isLoading } = useListParts({
    search,
    ...(showLowStock ? { lowStock: true } : {}),
    limit: 100,
  });

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Parts Inventory</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage workshop stock, pricing and margins.</p>
        </div>
        <Button className="font-bold tracking-wide shadow-sm">
          <Plus className="w-4 h-4 mr-2" />
          ADD PART
        </Button>
      </div>

      {/* Integrated Toolbar */}
      <div className="bg-card border border-border rounded-t-lg p-3 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 shadow-sm z-10 relative">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or part code..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background h-9 text-sm focus-visible:ring-1 border-border/60 font-mono uppercase placeholder:normal-case"
          />
        </div>
        <div className="flex items-center gap-4 bg-background border border-border/60 px-4 h-9 rounded-md">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="low-stock" 
              checked={showLowStock}
              onCheckedChange={(c) => setShowLowStock(!!c)}
              className="border-muted-foreground/50 data-[state=checked]:bg-destructive data-[state=checked]:border-destructive"
            />
            <label htmlFor="low-stock" className="text-xs font-semibold tracking-wider text-muted-foreground cursor-pointer">
              CRITICAL STOCK ONLY
            </label>
          </div>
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
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] text-muted-foreground uppercase tracking-widest font-bold bg-muted/50 sticky top-0 z-10 backdrop-blur-sm border-b border-border">
                <tr>
                  <th className="px-4 py-3 w-40 border-r border-border/30">Part Code</th>
                  <th className="px-4 py-3">Component Name</th>
                  <th className="px-4 py-3 w-32">Brand</th>
                  <th className="px-4 py-3 w-28 text-right bg-background/30">Stock Lvl</th>
                  <th className="px-4 py-3 w-32 text-right">Cost</th>
                  <th className="px-4 py-3 w-32 text-right">Retail</th>
                  <th className="px-4 py-3 w-24 text-right">Margin</th>
                  <th className="px-4 py-3 w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {parts?.map((part) => (
                  <tr 
                    key={part.id} 
                    className={`hover:bg-muted/50 transition-colors group ${part.isLowStock ? 'bg-destructive/5 hover:bg-destructive/10' : ''}`}
                  >
                    <td className="px-4 py-3 font-mono font-bold tracking-widest text-xs border-r border-border/30 bg-background/20 group-hover:bg-transparent transition-colors">
                      {part.partNumber}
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
                    <td className="px-4 py-3 text-right bg-background/20 group-hover:bg-transparent transition-colors">
                      <div className="flex items-baseline justify-end gap-1 font-mono text-xs">
                        <span className={`font-bold ${part.isLowStock ? 'text-destructive' : 'text-foreground'}`}>
                          {part.quantityInStock}
                        </span>
                        <span className="text-muted-foreground/50">/</span>
                        <span className="text-muted-foreground">{part.minStock}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground text-xs">
                      {Number(part.buyPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-foreground text-xs">
                      {Number(part.sellPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-bold font-mono tracking-wider bg-primary/10 text-primary border-primary/20">
                        {Number(part.profitMargin ?? 0).toFixed(0)}%
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {(!parts || parts.length === 0) && (
                  <tr>
                    <td colSpan={8}>
                      <div className="flex flex-col items-center justify-center p-16 text-center h-full">
                        <PackageSearch className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-base font-medium text-foreground">No inventory items found</p>
                        <p className="text-sm text-muted-foreground mt-1">Adjust search filters.</p>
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
