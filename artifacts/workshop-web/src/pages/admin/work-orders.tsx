import { useListWorkOrders } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function WorkOrders() {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  const { data: workOrders, isLoading } = useListWorkOrders({ search, limit: 50 });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Work Orders</h1>
        <Button onClick={() => setLocation("/admin/intake")}>New Work Order</Button>
      </div>
      <div className="flex gap-4 mb-6">
        <Input 
          placeholder="Search by order #, customer, vehicle..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
      </div>
      
      {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workOrders?.map((wo) => (
              <TableRow key={wo.id}>
                <TableCell>{wo.orderNumber}</TableCell>
                <TableCell>{wo.vehicle?.plate || "N/A"}</TableCell>
                <TableCell>{wo.customer?.fullName || "N/A"}</TableCell>
                <TableCell><Badge>{wo.status}</Badge></TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => setLocation(`/admin/work-orders/${wo.id}`)}>
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {workOrders?.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No work orders found.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
