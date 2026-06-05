import { useListParts, useCreatePart, useUpdatePart } from "@workspace/api-client-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { PackageSearch, Search, AlertTriangle, Plus, Edit } from "lucide-react";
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
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Parts Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage workshop stock and pricing.</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Part
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or part number..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox 
            id="low-stock" 
            checked={showLowStock}
            onCheckedChange={(c) => setShowLowStock(!!c)}
          />
          <label htmlFor="low-stock" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Show low stock only
          </label>
        </div>
      </div>
      
      {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <div className="border rounded-md overflow-hidden bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Part No.</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Margin</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {parts?.map((part) => (
                <TableRow key={part.id}>
                  <TableCell className="font-mono tracking-wider font-medium text-xs">{part.partNumber}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {part.isLowStock && <AlertTriangle className="w-4 h-4 text-destructive" />}
                      {part.name}
                    </div>
                  </TableCell>
                  <TableCell>{part.brand || "-"}</TableCell>
                  <TableCell className="text-right">
                    <span className={`font-semibold ${part.isLowStock ? 'text-destructive' : ''}`}>
                      {part.quantityInStock}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">/ {part.minStock}</span>
                  </TableCell>
                  <TableCell className="text-right">SAR {Number(part.buyPrice).toFixed(2)}</TableCell>
                  <TableCell className="text-right font-medium">SAR {Number(part.sellPrice).toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                      {Number(part.profitMargin ?? 0).toFixed(0)}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                      <Edit className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!parts || parts.length === 0) && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center h-32 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <PackageSearch className="w-8 h-8 mb-2 text-muted-foreground/50" />
                      <p>No inventory items found</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
