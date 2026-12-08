"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Settings,
  ShoppingBag,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AdminProfileDTO, StoreSettingsDTO } from "@/types/inventory";

interface AppShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clock, setClock] = useState("");
  const [admin, setAdmin] = useState<AdminProfileDTO | null>(null);
  const [settings, setSettings] = useState<StoreSettingsDTO | null>(null);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAdmin(data.admin ?? null);
        setSettings(data.settings ?? null);
        setAlertCount(data.lowStockAlertCount ?? 0);
      })
      .catch(() => undefined);

    const updateClock = () => {
      setClock(
        new Date().toLocaleString(undefined, {
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const navGroups = [
    {
      label: "Core",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/products", label: "Products", icon: Package },
        { href: "/inventory", label: "Inventory", icon: ClipboardList },
        { href: "/billing", label: "Billing / POS", icon: Receipt },
      ],
    },
    {
      label: "Operations",
      items: [
        { href: "/sales", label: "Sales", icon: ShoppingBag },
        { href: "/customers", label: "Customers", icon: Users },
        { href: "/analytics", label: "Analytics & Reports", icon: BarChart3 },
        {
          href: "/alerts",
          label: "Low Stock Alerts",
          icon: AlertTriangle,
          badge: alertCount,
        },
      ],
    },
    {
      label: "System",
      items: [{ href: "/settings", label: "Settings", icon: Settings }],
    },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-blue-500/20 bg-gradient-to-b from-navy-900 to-navy-950 transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-blue-500/20 px-4 py-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/35">
              <Boxes className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-100">
                {settings?.storeName ?? "NexaMart Retail"}
              </p>
              <p className="text-[11px] font-medium text-cyan-400">
                Inventory &amp; POS
              </p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "border border-blue-500/40 bg-gradient-to-r from-blue-600/30 to-blue-500/10 text-white shadow-inner"
                          : "border border-transparent text-slate-400 hover:border-blue-500/20 hover:bg-blue-500/10 hover:text-slate-100"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`h-4 w-4 ${
                            active ? "text-cyan-400" : "text-slate-400"
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="pt-1">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-sm font-medium text-slate-400 transition hover:border-red-500/25 hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </nav>

        <div className="border-t border-blue-500/20 p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/20 text-cyan-400">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-100">
                {admin?.fullName ?? "Store Administrator"}
              </p>
              <p className="text-[11px] text-slate-400">Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-blue-500/20 bg-navy-950/80 px-4 py-3.5 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-2 text-slate-200 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-50">{title}</h1>
              {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-400 md:inline">{clock}</span>
            <Link
              href="/alerts"
              className="relative rounded-xl border border-blue-500/25 bg-blue-500/10 p-2 text-slate-200 transition hover:border-blue-400/50 hover:bg-blue-500/20"
              title="Low Stock Alerts"
            >
              <Bell className="h-4 w-4" />
              {alertCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {alertCount}
                </span>
              )}
            </Link>
            <Link href="/billing" className="btn-primary-glow py-2 text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              <span>New Bill</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
