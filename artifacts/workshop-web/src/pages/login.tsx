import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Wrench } from "lucide-react";
import { LoginInputRole } from "@workspace/api-client-react/api.schemas";

export default function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<LoginInputRole>("admin");
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const loginMutation = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      toast({
        title: "Validation Error",
        description: "Please enter both identifier and password.",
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
        if (data.user.role === 'admin' || data.user.role === 'receptionist') {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/mechanic/dashboard");
        }
      },
      onError: (error: any) => {
        toast({
          title: "Login Failed",
          description: error.message || "Invalid credentials",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md bg-card p-8 rounded-xl shadow-lg border border-border">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
            <Wrench className="text-primary-foreground w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">WorkshopOS</h1>
          <p className="text-sm text-muted-foreground mt-1">Authorized Personnel Only</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="identifier">Username or Phone</Label>
            <Input 
              id="identifier" 
              placeholder="Enter your username" 
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input 
              id="password" 
              type="password" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button 
                type="button" 
                variant={role === "admin" ? "default" : "outline"}
                onClick={() => setRole("admin")}
                className="w-full"
              >
                Admin / Recep.
              </Button>
              <Button 
                type="button" 
                variant={role === "mechanic" ? "default" : "outline"}
                onClick={() => setRole("mechanic")}
                className="w-full"
              >
                Mechanic
              </Button>
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Authenticating..." : "Sign In"}
          </Button>
        </form>
      </div>
    </div>
  );
}
