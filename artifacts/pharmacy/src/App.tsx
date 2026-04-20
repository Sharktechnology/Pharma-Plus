import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AuthProvider, useAuth } from "@/lib/auth-context";
import Layout from "@/components/layout";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import POSPage from "@/pages/pos";
import SalesPage from "@/pages/sales";
import ProductsPage from "@/pages/products";
import InventoryPage from "@/pages/inventory";
import AlertsPage from "@/pages/alerts";
import SuppliersPage from "@/pages/suppliers";
import BranchesPage from "@/pages/branches";
import UsersPage from "@/pages/users";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function ProtectedRoute({ component: Component, roles }: { component: React.ComponentType; roles?: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <Spinner />;
  if (!user) return <Redirect to="/login" />;

  if (roles && !roles.includes(user.role)) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-full p-8">
          <div className="text-center">
            <p className="text-lg font-medium">Access Denied</p>
            <p className="text-muted-foreground text-sm mt-1">You don't have permission to view this page.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Spinner />;
  if (user) return <Redirect to="/dashboard" />;
  return <Component />;
}

function AppContent() {
  return (
    <Switch>
      <Route path="/login">
        <PublicRoute component={LoginPage} />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute component={DashboardPage} />
      </Route>
      <Route path="/pos">
        <ProtectedRoute component={POSPage} />
      </Route>
      <Route path="/sales">
        <ProtectedRoute component={SalesPage} />
      </Route>
      <Route path="/products">
        <ProtectedRoute component={ProductsPage} roles={["admin", "manager"]} />
      </Route>
      <Route path="/inventory">
        <ProtectedRoute component={InventoryPage} roles={["admin", "manager"]} />
      </Route>
      <Route path="/alerts">
        <ProtectedRoute component={AlertsPage} roles={["admin", "manager"]} />
      </Route>
      <Route path="/suppliers">
        <ProtectedRoute component={SuppliersPage} roles={["admin", "manager"]} />
      </Route>
      <Route path="/branches">
        <ProtectedRoute component={BranchesPage} roles={["admin"]} />
      </Route>
      <Route path="/users">
        <ProtectedRoute component={UsersPage} roles={["admin"]} />
      </Route>
      <Route path="/">
        <ProtectedRoute component={DashboardPage} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppContent />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
