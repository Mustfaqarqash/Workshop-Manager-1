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
  Menu,
  Droplets
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { ScrollArea } from "./ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "./language-switcher";
import { useLanguage } from "@/lib/language";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout: localLogout } = useAuth();
  const [, setLocation] = useLocation();
  const logoutMutation = useLogout();
  const [open, setOpen] = useState(false);
  const { t } = useTranslation(["nav", "common"]);
  const { isRTL } = useLanguage();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        localLogout();
        setLocation("/login");
      }
    });
  };

  const adminNav = [
    { name: t("nav:dashboard"), href: "/admin/dashboard", icon: LayoutDashboard },
    { name: t("nav:intake"), href: "/admin/intake", icon: ClipboardList },
    { name: t("nav:workOrders"), href: "/admin/work-orders", icon: Wrench },
    { name: t("nav:customers"), href: "/admin/customers", icon: Users },
    { name: t("nav:vehicles"), href: "/admin/vehicles", icon: Car },
    { name: t("nav:inventory"), href: "/admin/inventory", icon: PackageSearch },
    { name: t("nav:staff"), href: "/admin/staff", icon: Users },
    { name: t("nav:reports"), href: "/admin/reports", icon: BarChart3 },
    { name: t("nav:oilChanges"), href: "/admin/oil-changes", icon: Droplets },
  ];

  const mechanicNav = [
    { name: t("nav:myDashboard"), href: "/mechanic/dashboard", icon: LayoutDashboard },
  ];

  const nav = user?.role === 'mechanic' ? mechanicNav : adminNav;
  const [location] = useLocation();

  const NavLinks = () => (
    <div className="flex flex-col gap-1 w-full py-4">
      {nav.map((item) => {
        const isActive = location === item.href || location.startsWith(item.href + '/');
        return (
          <Link key={item.name} href={item.href}>
            <div
              className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-sm transition-all duration-200 cursor-pointer ${isActive ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'}`}
              onClick={() => setOpen(false)}
            >
              <item.icon className={`w-4 h-4 me-3 shrink-0 ${isActive ? 'opacity-100' : 'opacity-70'}`} />
              {item.name}
            </div>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex w-full font-sans text-foreground selection:bg-primary/20 selection:text-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-[260px] border-e border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl z-20">
        <div className="h-14 flex items-center px-4 border-b border-sidebar-border/50 bg-sidebar/95 backdrop-blur-sm">
          <div className="w-7 h-7 bg-primary rounded shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] flex items-center justify-center me-3 shrink-0">
            <Wrench className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="font-bold text-[15px] tracking-tight text-sidebar-foreground">{t("common:appName")}</span>
        </div>
        <ScrollArea className="flex-1 px-3">
          <NavLinks />
        </ScrollArea>
        <div className="p-3 border-t border-sidebar-border/50 bg-sidebar/50">
          <div className="flex items-center gap-3 mb-3 px-2 py-1.5 rounded-md hover:bg-sidebar-accent/50 transition-colors">
            <Avatar className="w-8 h-8 border border-sidebar-border rounded-md shadow-sm">
              <AvatarImage src={user?.photoUrl || undefined} className="object-cover" />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-foreground rounded-md text-xs font-medium">{user?.fullName?.substring(0,2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden leading-none">
              <span className="text-sm font-semibold truncate text-sidebar-foreground">{user?.fullName}</span>
              <span className="text-[11px] text-sidebar-foreground/60 mt-1 font-mono tracking-tight">{user?.role ? t(`common:roles.${user.role}`) : ""}</span>
            </div>
          </div>
          <LanguageSwitcher className="mb-2" />
          <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/15 h-8 px-2 text-xs" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5 me-2" />
            {t("common:actions.signOut")}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden h-14 border-b border-border bg-card flex items-center justify-between px-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ms-2 h-8 w-8 text-muted-foreground">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side={isRTL ? "right" : "left"} className="w-[260px] p-0 flex flex-col bg-sidebar border-sidebar-border text-sidebar-foreground">
                <div className="h-14 flex items-center px-4 border-b border-sidebar-border/50">
                  <div className="w-7 h-7 bg-primary rounded flex items-center justify-center me-3 shadow-sm">
                    <Wrench className="w-3.5 h-3.5 text-primary-foreground" />
                  </div>
                  <span className="font-bold text-[15px] tracking-tight">{t("common:appName")}</span>
                </div>
                <ScrollArea className="flex-1 px-3">
                  <NavLinks />
                </ScrollArea>
                <div className="p-3 border-t border-sidebar-border/50">
                   <div className="flex items-center gap-3 mb-3 px-2">
                    <Avatar className="w-8 h-8 rounded-md border border-sidebar-border">
                      <AvatarImage src={user?.photoUrl || undefined} />
                      <AvatarFallback className="bg-sidebar-accent text-xs rounded-md">{user?.fullName?.substring(0,2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col overflow-hidden">
                      <span className="text-sm font-semibold truncate">{user?.fullName}</span>
                      <span className="text-[11px] text-sidebar-foreground/60 mt-0.5 font-mono">{user?.role ? t(`common:roles.${user.role}`) : ""}</span>
                    </div>
                  </div>
                  <LanguageSwitcher className="mb-2" />
                  <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/15 h-8 px-2 text-xs" onClick={handleLogout}>
                    <LogOut className="w-3.5 h-3.5 me-2" />
                    {t("common:actions.signOut")}
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <div className="flex items-center gap-2">
               <div className="w-5 h-5 bg-primary rounded flex items-center justify-center shadow-sm">
                  <Wrench className="w-2.5 h-2.5 text-primary-foreground" />
               </div>
               <span className="font-bold text-[15px] tracking-tight">{t("common:appName")}</span>
            </div>
          </div>
          <Avatar className="w-7 h-7 rounded-md border border-border">
            <AvatarFallback className="text-[10px] rounded-md bg-secondary text-secondary-foreground font-medium">{user?.fullName?.substring(0,2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-[#F9FAFB] dark:bg-[#0A0A0A] relative">
          <div className="absolute inset-0 pointer-events-none opacity-[0.015] dark:opacity-[0.03]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}></div>
          <div className="relative z-10 min-h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
