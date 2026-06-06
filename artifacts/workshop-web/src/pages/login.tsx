import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Wrench, Gauge, LockKeyhole } from "lucide-react";
import { LoginInputRole } from "@workspace/api-client-react/api.schemas";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<LoginInputRole>("admin");
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation(["auth", "common"]);

  const loginMutation = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      toast({
        title: t("common:toast.validationError"),
        description: t("auth:validationDescription"),
        variant: "destructive"
      });
      return;
    }

    loginMutation.mutate({
      data: {
        identifier,
        password,
        role
      }
    }, {
      onSuccess: (data) => {
        login(data.user, data.token);
        if (data.user.role === 'admin' || (data.user.role as string) === 'receptionist') {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/mechanic/dashboard");
        }
      },
      onError: (error: any) => {
        toast({
          title: t("common:toast.accessDenied"),
          description: error.message || t("auth:invalidCredentials"),
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-[#0A0A0A] p-4 relative overflow-hidden">
      {/* Background elements for industrial vibe */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02] dark:opacity-[0.04]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}></div>
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-primary/80 to-primary"></div>
      
      {/* Decorative grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_30%,transparent_100%)] pointer-events-none opacity-50 dark:opacity-20"></div>

      <div className="w-full max-w-sm relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-sidebar rounded-lg flex items-center justify-center mb-5 shadow-xl border border-border shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] relative">
            <div className="absolute inset-0 rounded-lg overflow-hidden">
               <div className="w-full h-full bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_50%,transparent_75%)] bg-[length:250%_250%,100%_100%]"></div>
            </div>
            <Wrench className="text-primary w-7 h-7 relative z-10" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            {t("common:appName")}
          </h1>
          <div className="flex items-center gap-2 mt-2 px-3 py-1 bg-muted rounded-full border border-border/50 shadow-sm">
            <LockKeyhole className="w-3.5 h-3.5 text-muted-foreground" />
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest font-semibold">{t("common:authorizedAccess")}</p>
          </div>
          <div className="mt-4 w-32">
            <LanguageSwitcher />
          </div>
        </div>

        <div className="bg-card p-8 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-border/60 relative overflow-hidden backdrop-blur-xl">
          <div className="absolute top-0 left-0 w-full h-1 bg-primary"></div>
          
          <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="identifier" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("auth:operatorId")}</Label>
                <div className="relative">
                  <Input 
                    id="identifier" 
                    placeholder={t("auth:identifierPlaceholder")} 
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full ps-10 h-11 bg-background border-border/60 focus-visible:ring-1 shadow-sm font-mono text-sm transition-all"
                  />
                  <UserIcon className="w-4 h-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
              
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("auth:passcode")}</Label>
                <div className="relative">
                  <Input 
                    id="password" 
                    type="password" 
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full ps-10 h-11 bg-background border-border/60 focus-visible:ring-1 shadow-sm font-mono text-sm transition-all tracking-widest"
                  />
                  <KeyRoundIcon className="w-4 h-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("auth:clearanceLevel")}</Label>
              <div className="grid grid-cols-2 gap-2 bg-muted/50 p-1 rounded-lg border border-border/50">
                <button 
                  type="button" 
                  onClick={() => setRole("admin")}
                  className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-md transition-all text-xs font-medium ${role === "admin" ? "bg-background shadow-sm border border-border text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-background/50"}`}
                >
                  <Gauge className="w-4 h-4 mb-1" />
                  {t("auth:admin")}
                </button>
                <button 
                  type="button" 
                  onClick={() => setRole("mechanic")}
                  className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-md transition-all text-xs font-medium ${role === "mechanic" ? "bg-background shadow-sm border border-border text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-background/50"}`}
                >
                  <Wrench className="w-4 h-4 mb-1" />
                  {t("auth:mechanic")}
                </button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 text-sm font-bold shadow-md hover:shadow-lg transition-all" 
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin"></div>
                  {t("auth:authenticating")}
                </span>
              ) : t("auth:engageSystem")}
            </Button>
          </form>
        </div>
        
        <div className="mt-8 text-center">
           <p className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-widest">{t("auth:systemBuild")}</p>
        </div>
      </div>
    </div>
  );
}

function UserIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function KeyRoundIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 18v3c0 .6.4 1 1 1h4v-3h3v-3h2l1.4-1.4a6.5 6.5 0 1 0-4-4Z" />
      <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
    </svg>
  );
}
