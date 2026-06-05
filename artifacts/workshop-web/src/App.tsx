import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";

// Layouts
import { AppLayout } from "@/components/layout";

// Pages
import Login from "@/pages/login";
import AdminDashboard from "@/pages/admin/dashboard";
import MechanicDashboard from "@/pages/mechanic/dashboard";
import WorkOrders from "@/pages/admin/work-orders";
import WorkOrderDetail from "@/pages/admin/work-order-detail";
import Customers from "@/pages/admin/customers";
import CustomerDetail from "@/pages/admin/customer-detail";
import Vehicles from "@/pages/admin/vehicles";
import VehicleDetail from "@/pages/admin/vehicle-detail";
import Staff from "@/pages/admin/staff";
import StaffDetail from "@/pages/admin/staff-detail";
import Inventory from "@/pages/admin/inventory";
import Reports from "@/pages/admin/reports";
import Intake from "@/pages/admin/intake";
import TaskDetail from "@/pages/mechanic/task-detail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, allowedRoles }: { component: any, allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        setLocation("/login");
      } else if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Redirect to their respective dashboard if they try to access an unauthorized route
        if (user.role === 'admin' || (user.role as string) === 'receptionist') {
          setLocation("/admin/dashboard");
        } else {
          setLocation("/mechanic/dashboard");
        }
      }
    }
  }, [user, isLoading, setLocation, allowedRoles]);

  if (isLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null; // Will redirect in useEffect
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Admin / Receptionist Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute component={AdminDashboard} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/intake">
        <ProtectedRoute component={Intake} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/work-orders">
        <ProtectedRoute component={WorkOrders} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/work-orders/new">
        {() => {
          const [, setLocation] = useLocation();
          useEffect(() => setLocation("/admin/intake"), [setLocation]);
          return null;
        }}
      </Route>
      <Route path="/admin/work-orders/:id">
        <ProtectedRoute component={WorkOrderDetail} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/customers">
        <ProtectedRoute component={Customers} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/customers/:id">
        <ProtectedRoute component={CustomerDetail} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/vehicles">
        <ProtectedRoute component={Vehicles} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/vehicles/:id">
        <ProtectedRoute component={VehicleDetail} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/staff">
        <ProtectedRoute component={Staff} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/staff/:id">
        <ProtectedRoute component={StaffDetail} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/inventory">
        <ProtectedRoute component={Inventory} allowedRoles={['admin', 'receptionist']} />
      </Route>
      <Route path="/admin/reports">
        <ProtectedRoute component={Reports} allowedRoles={['admin', 'receptionist']} />
      </Route>

      {/* Mechanic Routes */}
      <Route path="/mechanic/dashboard">
        <ProtectedRoute component={MechanicDashboard} allowedRoles={['mechanic']} />
      </Route>
      <Route path="/mechanic/tasks/:id">
        <ProtectedRoute component={TaskDetail} allowedRoles={['mechanic', 'admin', 'receptionist']} />
      </Route>

      {/* Redirect root based on role */}
      <Route path="/">
        {() => {
          if (!user) return <Login />;
          if (user.role === 'admin' || (user.role as string) === 'receptionist') return <ProtectedRoute component={AdminDashboard} allowedRoles={['admin', 'receptionist']} />;
          return <ProtectedRoute component={MechanicDashboard} allowedRoles={['mechanic']} />;
        }}
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
