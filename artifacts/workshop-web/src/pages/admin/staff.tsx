import { useListStaff } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Wrench, Briefcase, Calendar } from "lucide-react";

export default function Staff() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { data: staff, isLoading } = useListStaff({});

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Directory</h1>
          <p className="text-muted-foreground mt-1">Manage mechanics and workshop personnel.</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setLocation("/admin/staff/new")}>
            <Plus className="w-4 h-4 mr-2" />
            Add Staff
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="w-12 h-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {staff?.map((member) => (
            <Card key={member.id} className="overflow-hidden flex flex-col">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-12 h-12 border-2 border-background shadow-sm">
                      <AvatarImage src={member.photoUrl || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {member.fullName.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-lg leading-none">{member.fullName}</h3>
                      <p className="text-sm text-muted-foreground capitalize mt-1">{member.role}</p>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-4 text-sm">
                <div className="flex flex-wrap gap-2">
                  {member.availability === 'available' && <Badge variant="default" className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20">Available</Badge>}
                  {member.availability === 'busy' && <Badge variant="default" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20">Busy</Badge>}
                  {member.availability === 'on_leave' && <Badge variant="default" className="bg-red-500/10 text-red-600 hover:bg-red-500/20 border-red-500/20">On Leave</Badge>}
                  
                  {member.specialization && (
                    <Badge variant="outline" className="capitalize">
                      <Wrench className="w-3 h-3 mr-1" />
                      {member.specialization.replace('_', ' ')}
                    </Badge>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-y-3 pt-2">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">Active Jobs</span>
                    <span className="font-medium mt-1">{member.activeOrderCount || 0}</span>
                  </div>
                  {user?.role === 'admin' && member.baseSalary && (
                    <div className="flex flex-col">
                      <span className="text-muted-foreground text-xs uppercase tracking-wider font-semibold">Base Salary</span>
                      <span className="font-medium mt-1">SAR {member.baseSalary.toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="pt-4 border-t bg-muted/20">
                <Button variant="outline" className="w-full bg-background" onClick={() => setLocation(`/admin/staff/${member.id}`)}>
                  View Profile
                </Button>
              </CardFooter>
            </Card>
          ))}
          {(!staff || staff.length === 0) && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-muted-foreground border border-dashed rounded-lg">
              <Users className="w-12 h-12 mb-4 text-muted-foreground/30" />
              <p>No staff members found</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
