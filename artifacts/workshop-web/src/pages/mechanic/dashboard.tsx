import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListWorkOrders } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Clock, Wrench, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function MechanicDashboard() {
  const { user } = useAuth();
  
  const { data: workOrders, isLoading } = useListWorkOrders(
    { mechanicId: user?.id },
    { query: { queryKey: ["workOrders", { mechanicId: user?.id }] } }
  );

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Workspace</h1>
        <p className="text-muted-foreground mt-1">Welcome back, {user?.fullName}. Here are your assigned tasks.</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Active Work Orders</h2>
        
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="py-4"><Skeleton className="h-6 w-1/3" /></CardHeader>
                <CardContent><Skeleton className="h-4 w-1/4" /></CardContent>
              </Card>
            ))}
          </div>
        ) : workOrders && workOrders.length > 0 ? (
          <div className="grid gap-4">
            {workOrders.map((wo) => (
              <Card key={wo.id} className="hover-elevate transition-colors border-border/50">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-medium text-primary bg-primary/10 px-2 py-1 rounded text-sm">
                          {wo.orderNumber}
                        </span>
                        <Badge variant={
                          wo.priority === 'urgent' || wo.priority === 'vip' ? 'destructive' : 'secondary'
                        }>
                          {wo.priority}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {wo.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      <div>
                        <h3 className="text-lg font-semibold">
                          {wo.vehicle?.year} {wo.vehicle?.type.toUpperCase()} {wo.vehicle?.subModel}
                        </h3>
                        <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                          <span className="bg-secondary px-2 py-0.5 rounded font-mono text-xs text-secondary-foreground border border-secondary-border">
                            {wo.vehicle?.plate}
                          </span>
                          <span>•</span>
                          <span>{wo.customer?.fullName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 min-w-[140px]">
                      <Link href={`/mechanic/tasks/${wo.id}`}>
                        <Button className="w-full">Open Task</Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-muted/50 border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-lg font-medium">All caught up!</h3>
              <p className="text-muted-foreground text-sm max-w-[300px] mt-2">
                You have no active work orders assigned to you at the moment.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
