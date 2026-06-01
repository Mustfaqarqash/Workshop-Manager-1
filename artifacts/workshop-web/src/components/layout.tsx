import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLogout } from "@workspace/api-client-react";
import { 
  LayoutDashboard, 
  Users, 
  Car, 
  ClipboardList, 
  Wrench, 
  PackageSearch, 
  BarChart3, 
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { ScrollArea } from "./ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useState } from "react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout: localLogout } = useAuth();
  const [, setLocation] = useLocation();
  const logoutMutation = useLogout();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        localLogout();
        setLocation("/login");
      }
    });
  };

  const adminNav = [
    { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Intake Wizard", href: "/admin/intake", icon: ClipboardList },
    { name: "Work Orders", href: "/admin/work-orders", icon: Wrench },
    { name: "Customers", href: "/admin/customers", icon: Users },
    { name: "Vehicles", href: "/admin/vehicles", icon: Car },
    { name: "Inventory", href: "/admin/inventory", icon: PackageSearch },
    { name: "Staff", href: "/admin/staff", icon: Users },
    { name: "Reports", href: "/admin/reports", icon: BarChart3 },
  ];

  const mechanicNav = [
    { name: "My Dashboard", href: "/mechanic/dashboard", icon: LayoutDashboard },
  ];

  const nav = user?.role === 'mechanic' ? mechanicNav : adminNav;
  const [location] = useLocation();

  const NavLinks = () => (
    <div className="flex flex-col gap-1 w-full py-4">
      {nav.map((item) => {
        const isActive = location === item.href || location.startsWith(item.href + '/');
        return (
          <Link key={item.name} href={item.href}>
            <Button 
              variant={isActive ? "secondary" : "ghost"} 
              className={`w-full justify-start ${isActive ? 'bg-secondary font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setOpen(false)}
            >
              <item.icon className="w-5 h-5 mr-3" />
              {item.name}
            </Button>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex w-full">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center mr-3">
            <Wrench className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg tracking-tight">WorkshopOS</span>
        </div>
        <ScrollArea className="flex-1 px-4">
          <NavLinks />
        </ScrollArea>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-4 px-2">
            <Avatar>
              <AvatarImage src={user?.photoUrl || undefined} />
              <AvatarFallback>{user?.fullName?.substring(0,2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate">{user?.fullName}</span>
              <span className="text-xs text-muted-foreground capitalize">{user?.role}</span>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden h-16 border-b border-border bg-card flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ml-2">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0 flex flex-col">
                <div className="h-16 flex items-center px-6 border-b border-border">
                  <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center mr-3">
                    <Wrench className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <span className="font-bold text-lg tracking-tight">WorkshopOS</span>
                </div>
                <ScrollArea className="flex-1 px-4">
                  <NavLinks />
                </ScrollArea>
                <div className="p-4 border-t border-border">
                  <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <span className="font-bold text-lg tracking-tight">WorkshopOS</span>
          </div>
          <Avatar className="w-8 h-8">
            <AvatarFallback>{user?.fullName?.substring(0,2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-background/50">
          {children}
        </main>
      </div>
    </div>
  );
}
