import { useListVehicles } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Car, Search, Plus, Filter } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Vehicles() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [, setLocation] = useLocation();
  
  const { data: vehicles, isLoading } = useListVehicles({
    search,
    ...(typeFilter !== "all" ? { type: typeFilter } : {}),
    limit: 50,
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Vehicles</h1>
          <p className="text-muted-foreground mt-1">Fleet registry and service history.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search by plate or VIN..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="vito">Vito</SelectItem>
            <SelectItem value="sprinter">Sprinter</SelectItem>
            <SelectItem value="atego">Atego</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <div className="border rounded-md overflow-hidden bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plate</TableHead>
                <TableHead>Type / Model</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Mileage</TableHead>
                <TableHead>Last Service</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicles?.map((vehicle) => (
                <TableRow key={vehicle.id}>
                  <TableCell className="font-bold font-mono tracking-wider">{vehicle.plate}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">{vehicle.type}</Badge>
                      <span className="text-sm text-muted-foreground">{vehicle.subModel || "Standard"}</span>
                    </div>
                  </TableCell>
                  <TableCell>{vehicle.year}</TableCell>
                  <TableCell>
                    {vehicle.customer ? (
                      <span 
                        className="text-primary hover:underline cursor-pointer" 
                        onClick={() => setLocation(`/admin/customers/${vehicle.customerId}`)}
                      >
                        {vehicle.customer.fullName}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {vehicle.currentMileage ? `${vehicle.currentMileage.toLocaleString()} km` : "-"}
                  </TableCell>
                  <TableCell>
                    {vehicle.lastServiceDate ? new Date(vehicle.lastServiceDate).toLocaleDateString() : "Never"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setLocation(`/admin/vehicles/${vehicle.id}`)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!vehicles || vehicles.length === 0) && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-32 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <Car className="w-8 h-8 mb-2 text-muted-foreground/50" />
                      <p>No vehicles found</p>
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
