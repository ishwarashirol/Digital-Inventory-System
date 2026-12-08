"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { History, Pencil, Search, Trash2, UserPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { formatMoney } from "@/lib/format";
import { CustomerDTO } from "@/types/inventory";

export default function CustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [currency, setCurrency] = useState("₹");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerDTO | null>(null);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set("keyword", keyword.trim());
      const [custRes, setRes] = await Promise.all([
        fetch(`/api/customers?${params.toString()}`),
        fetch("/api/settings"),
      ]);
      const custData = await custRes.json();
      const setData = await setRes.json();
      setCustomers(Array.isArray(custData) ? custData : []);
      setCurrency(setData.settings?.currencySymbol ?? "₹");
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openAdd = () => {
    setEditing(null);
    setFullName("");
    setPhoneNumber("");
    setEmail("");
    setAddress("");
    setModalOpen(true);
  };

  const openEdit = (c: CustomerDTO) => {
    setEditing(c);
    setFullName(c.fullName);
    setPhoneNumber(c.phoneNumber);
    setEmail(c.email ?? "");
    setAddress(c.address ?? "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/customers/${editing.id}` : "/api/customers";
    const method = editing ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phoneNumber, email, address }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to save customer.", "error");
      return;
    }
    showToast(
      editing ? `Updated '${data.fullName}'.` : `Customer '${data.fullName}' added.`,
      "success"
    );
    setModalOpen(false);
    loadCustomers();
  };

  const handleDelete = async (c: CustomerDTO) => {
    if (!window.confirm(`Delete customer '${c.fullName}'?`)) return;
    const res = await fetch(`/api/customers/${c.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not delete customer.", "error");
      return;
    }
    showToast(`Customer '${c.fullName}' deleted.`, "success");
    loadCustomers();
  };

  return (
    <AppShell
      title="Customer Management"
      subtitle="Manage customer profiles and inspect purchase histories"
    >
      <div className="glass-card mb-6 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="input-navy pl-9"
              placeholder="Search by customer ID, name, phone, or email..."
            />
          </div>
          <button type="button" onClick={openAdd} className="btn-primary-glow">
            <UserPlus className="h-4 w-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="border-b border-blue-500/20 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-100">
            Registered Customers{" "}
            <span className="ml-2 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-xs text-blue-300">
              {customers.length}
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Customer ID</th>
                <th className="px-4 py-3.5">Full Name</th>
                <th className="px-4 py-3.5">Phone Number</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Address</th>
                <th className="px-4 py-3.5 text-right">Orders</th>
                <th className="px-4 py-3.5 text-right">Total Spent</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/10">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="transition hover:bg-blue-500/5">
                    <td className="px-4 py-3.5">
                      <code className="text-xs text-cyan-300">{c.customerCode}</code>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/customers/${c.id}`}
                        className="font-semibold text-slate-100 hover:text-cyan-300"
                      >
                        {c.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">{c.phoneNumber}</td>
                    <td className="px-4 py-3.5 text-slate-400">{c.email || "-"}</td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-xs text-slate-400">
                      {c.address || "-"}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right">
                      <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                        {c.orderCount ?? 0}
                      </span>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-slate-100">
                      {formatMoney(c.totalSpent ?? 0, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <Link
                          href={`/customers/${c.id}`}
                          className="btn-secondary-navy px-2.5 py-1.5 text-xs"
                          title="Purchase History"
                        >
                          <History className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="btn-secondary-navy px-2.5 py-1.5 text-xs"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="btn-danger-soft px-2.5 py-1.5 text-xs"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? "Edit Customer" : "Add Customer"}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Full Name *</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-navy"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Phone Number *</label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="input-navy"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-navy"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-navy"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary-glow">
              {editing ? "Update Customer" : "Save Customer"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
