import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";
import { useSyncQueue } from "@/lib/use-sync-queue";

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  roles: string[];
}

function LayoutIcon({ path }: { path: string }) {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={path} />
    </svg>
  );
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutIcon path="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />,
    roles: ["admin", "manager", "cashier"],
  },
  {
    label: "Point of Sale",
    href: "/pos",
    icon: <LayoutIcon path="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />,
    roles: ["admin", "manager", "cashier"],
  },
  {
    label: "Sales History",
    href: "/sales",
    icon: <LayoutIcon path="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />,
    roles: ["admin", "manager", "cashier"],
  },
  {
    label: "Products",
    href: "/products",
    icon: <LayoutIcon path="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />,
    roles: ["admin", "manager"],
  },
  {
    label: "Inventory",
    href: "/inventory",
    icon: <LayoutIcon path="M4 6h16M4 10h16M4 14h16M4 18h16" />,
    roles: ["admin", "manager"],
  },
  {
    label: "Alerts",
    href: "/alerts",
    icon: <LayoutIcon path="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />,
    roles: ["admin", "manager"],
  },
  {
    label: "Suppliers",
    href: "/suppliers",
    icon: <LayoutIcon path="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />,
    roles: ["admin", "manager"],
  },
  {
    label: "Branches",
    href: "/branches",
    icon: <LayoutIcon path="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />,
    roles: ["admin"],
  },
  {
    label: "Users",
    href: "/users",
    icon: <LayoutIcon path="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />,
    roles: ["admin"],
  },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const visibleNav = navItems.filter(item => user && item.roles.includes(user.role));

  const getRoleBadgeColor = (role: string) => {
    if (role === "admin") return "bg-red-500/20 text-red-300 border-red-500/30";
    if (role === "manager") return "bg-amber-500/20 text-amber-300 border-amber-500/30";
    return "bg-teal-500/20 text-teal-300 border-teal-500/30";
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="w-56 shrink-0 flex flex-col bg-sidebar border-r border-sidebar-border overflow-y-auto">
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-sidebar-foreground">PharmaCare</p>
              <p className="text-xs text-sidebar-foreground/50">Management</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          {visibleNav.map(item => {
            const isActive = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors cursor-pointer",
                  isActive
                    ? "bg-teal-500/20 text-teal-300"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-2 border-t border-sidebar-border">
          <OfflineIndicator />
        </div>

        <div className="p-3 border-t border-sidebar-border">
          {user && (
            <div className="space-y-2">
              <div className="px-1">
                <p className="text-sm font-medium text-sidebar-foreground">{user.fullName}</p>
                <p className="text-xs text-sidebar-foreground/50">{user.branchName ?? "All Branches"}</p>
              </div>
              <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border", getRoleBadgeColor(user.role))}>
                {user.role}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="w-full justify-start text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10 h-8"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign Out
              </Button>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

function OfflineIndicator() {
  const { online, syncing, pendingCount, sync } = useSyncQueue();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-xs">
        {online ? (
          <>
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-300">Online</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-amber-300">Offline mode</span>
          </>
        )}
      </div>
      {pendingCount > 0 && (
        <div className="flex items-center justify-between text-[11px] bg-sidebar-accent/40 rounded px-2 py-1.5">
          <span className="text-sidebar-foreground/80">
            {pendingCount} sale{pendingCount !== 1 ? "s" : ""} queued
          </span>
          <button
            onClick={() => void sync()}
            disabled={!online || syncing}
            className="text-teal-300 hover:text-teal-200 disabled:opacity-40 disabled:cursor-not-allowed"
            title={online ? "Sync now" : "Connect to sync"}
          >
            <RefreshCw className={cn("w-3 h-3", syncing && "animate-spin")} />
          </button>
        </div>
      )}
    </div>
  );
}
