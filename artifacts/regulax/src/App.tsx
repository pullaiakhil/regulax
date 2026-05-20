import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";
import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import Regulations from "./pages/regulations";
import Tasks from "./pages/tasks";
import Branches from "./pages/branches";
import Proofs from "./pages/proofs";
import Reports from "./pages/reports";
import AI from "./pages/ai";
import Settings from "./pages/settings";
import Admin from "./pages/admin";
import { AuthProvider } from "./lib/auth-context";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/regulations" component={Regulations} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/branches" component={Branches} />
      <Route path="/proofs" component={Proofs} />
      <Route path="/reports" component={Reports} />
      <Route path="/ai" component={AI} />
      <Route path="/settings" component={Settings} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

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
