import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  Building2,
  FileBadge,
  PieChart,
  Bot,
  Settings,
  LogOut,
  Activity,
  Shield,
  X,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth-context";

const officerNav = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Regulations", href: "/regulations", icon: FileText },
  { name: "Tasks", href: "/tasks", icon: CheckSquare },
  { name: "Branches", href: "/branches", icon: Building2 },
  { name: "Proofs", href: "/proofs", icon: FileBadge },
  { name: "Reports", href: "/reports", icon: PieChart },
  { name: "AI Assistant", href: "/ai", icon: Bot },
  { name: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  const navigation = officerNav;

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card/95 backdrop-blur-xl border-white/5">
      {/* Logo row */}
      <div className="flex h-16 items-center gap-3 border-b border-white/5 px-6 shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-emerald-500 shadow-lg shadow-blue-500/20">
          <Activity className="h-5 w-5 text-white" />
        </div>
        <span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-lg font-bold text-transparent flex-1">
          RegulaX AI
        </span>
        {/* Close button — mobile only */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-muted-foreground hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <ScrollArea className="flex-1 px-4 py-6">
        <nav className="flex flex-col gap-1">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href} onClick={onClose}>
                <div
                  data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, "-")}`}
                  className={cn(
                    "group relative flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "text-white"
                      : "text-muted-foreground hover:bg-white/5 hover:text-white"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/20 to-emerald-500/20 border border-white/10"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <item.icon
                    className={cn(
                      "relative z-10 h-5 w-5 transition-colors duration-200",
                      isActive ? "text-emerald-400" : "group-hover:text-blue-400"
                    )}
                  />
                  <span className="relative z-10">{item.name}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        {isAdmin && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
              Administration
            </p>
            <Link href="/admin" onClick={onClose}>
              <div
                data-testid="nav-admin-panel"
                className={cn(
                  "group relative flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  location === "/admin"
                    ? "text-white"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white"
                )}
              >
                {location === "/admin" && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-500/20 to-blue-500/20 border border-white/10"
                    initial={false}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <Shield
                  className={cn(
                    "relative z-10 h-5 w-5 transition-colors duration-200",
                    location === "/admin" ? "text-violet-400" : "group-hover:text-violet-400"
                  )}
                />
                <span className="relative z-10">Admin Panel</span>
              </div>
            </Link>
          </div>
        )}
      </ScrollArea>

      <div className="border-t border-white/5 p-4 shrink-0">
        <button
          onClick={() => logout()}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/5 hover:text-red-400"
          data-testid="button-signout"
        >
          <LogOut className="h-5 w-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
