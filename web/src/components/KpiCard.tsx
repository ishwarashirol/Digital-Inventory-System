"use client";

import React from "react";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "blue" | "cyan" | "green" | "amber" | "red" | "purple";
}

const ACCENT_MAP: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  blue: "bg-blue-500/15 text-blue-400 border-blue-500/25",
  cyan: "bg-cyan-500/15 text-cyan-400 border-cyan-500/25",
  green: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  amber: "bg-amber-500/15 text-amber-400 border-amber-500/25",
  red: "bg-red-500/15 text-red-400 border-red-500/25",
  purple: "bg-indigo-500/15 text-indigo-400 border-indigo-500/25",
};

export function KpiCard({
  label,
  value,
  subtitle,
  icon,
  accent = "blue",
}: KpiCardProps) {
  return (
    <div className="group rounded-2xl border border-blue-500/20 bg-gradient-to-br from-navy-800/90 to-navy-950/95 p-5 shadow-card transition duration-200 hover:-translate-y-1 hover:border-blue-400/45 hover:shadow-glow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="tabular-nums mt-1.5 truncate text-2xl font-bold text-slate-50">
            {value}
          </p>
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${ACCENT_MAP[accent]}`}
        >
          {icon}
        </div>
      </div>
      {subtitle && <p className="mt-2.5 text-xs text-slate-400">{subtitle}</p>}
    </div>
  );
}
