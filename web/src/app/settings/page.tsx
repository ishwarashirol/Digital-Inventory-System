"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Save, Shield, Store, Tag, Trash2, UserCog } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { AdminProfileDTO, CategoryDTO, StoreSettingsDTO } from "@/types/inventory";

export default function SettingsPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);

  const [store, setStore] = useState<StoreSettingsDTO>({
    id: 1,
    storeName: "",
    tagline: "",
    address: "",
    phone: "",
    email: "",
    taxId: "",
    defaultTaxRate: 5,
    currencySymbol: "₹",
  });

  const [admin, setAdmin] = useState<AdminProfileDTO>({
    id: 1,
    username: "admin",
    fullName: "",
    email: "",
    role: "ADMIN",
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (data.settings) setStore(data.settings);
      if (data.admin) setAdmin(data.admin);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "store", ...store }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to update store settings.", "error");
      return;
    }
    showToast("Store settings saved.", "success");
    loadSettings();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "profile",
        fullName: admin.fullName,
        email: admin.email,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to update profile.", "error");
      return;
    }
    showToast("Administrator profile updated.", "success");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "password",
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to change password.", "error");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password changed successfully.", "success");
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName, description: newCatDesc }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to create category.", "error");
      return;
    }
    setNewCatName("");
    setNewCatDesc("");
    showToast(`Category '${data.name}' added.`, "success");
    loadSettings();
  };

  const handleDeleteCategory = async (c: CategoryDTO) => {
    if (!window.confirm(`Delete category '${c.name}'?`)) return;
    const res = await fetch(`/api/categories/${c.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not delete category.", "error");
      return;
    }
    showToast(`Category '${c.name}' deleted.`, "success");
    loadSettings();
  };

  return (
    <AppShell
      title="Store & Admin Settings"
      subtitle="Configure store invoice details, GST rate, categories & admin credentials"
    >
      {loading ? (
        <div className="glass-card p-10 text-center text-slate-400">
          Loading settings...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Store Settings */}
          <div className="glass-card p-6 xl:col-span-6">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-100">
              <Store className="h-4 w-4 text-blue-400" /> Store Profile &amp; Invoice Settings
            </h2>
            <form onSubmit={handleSaveStore} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-slate-300">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    value={store.storeName}
                    onChange={(e) => setStore({ ...store, storeName: e.target.value })}
                    className="input-navy"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Currency Symbol *
                  </label>
                  <input
                    type="text"
                    value={store.currencySymbol}
                    onChange={(e) =>
                      setStore({ ...store, currencySymbol: e.target.value })
                    }
                    className="input-navy"
                    maxLength={8}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Tagline</label>
                  <input
                    type="text"
                    value={store.tagline}
                    onChange={(e) => setStore({ ...store, tagline: e.target.value })}
                    className="input-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Default GST / Tax (%) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={store.defaultTaxRate}
                    onChange={(e) =>
                      setStore({ ...store, defaultTaxRate: Number(e.target.value) })
                    }
                    className="input-navy"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Phone</label>
                  <input
                    type="text"
                    value={store.phone}
                    onChange={(e) => setStore({ ...store, phone: e.target.value })}
                    className="input-navy"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    GSTIN / Tax ID
                  </label>
                  <input
                    type="text"
                    value={store.taxId}
                    onChange={(e) => setStore({ ...store, taxId: e.target.value })}
                    className="input-navy"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Business Email
                </label>
                <input
                  type="email"
                  value={store.email}
                  onChange={(e) => setStore({ ...store, email: e.target.value })}
                  className="input-navy"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Store Address
                </label>
                <textarea
                  rows={2}
                  value={store.address}
                  onChange={(e) => setStore({ ...store, address: e.target.value })}
                  className="input-navy"
                />
              </div>

              <div className="flex justify-end">
                <button type="submit" className="btn-primary-glow">
                  <Save className="h-4 w-4" /> Save Store Settings
                </button>
              </div>
            </form>
          </div>

          {/* Admin Profile & Password */}
          <div className="space-y-6 xl:col-span-6">
            <div className="glass-card p-6">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-100">
                <UserCog className="h-4 w-4 text-cyan-400" /> Administrator Profile
              </h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">
                      Username
                    </label>
                    <input
                      type="text"
                      value={admin.username}
                      disabled
                      className="input-navy opacity-60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={admin.fullName}
                      onChange={(e) => setAdmin({ ...admin, fullName: e.target.value })}
                      className="input-navy"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Email</label>
                    <input
                      type="email"
                      value={admin.email}
                      onChange={(e) => setAdmin({ ...admin, email: e.target.value })}
                      className="input-navy"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-secondary-navy">
                    Update Profile
                  </button>
                </div>
              </form>
            </div>

            <div className="glass-card p-6">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-100">
                <Shield className="h-4 w-4 text-amber-400" /> Change Admin Password
              </h2>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Current Password *
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="input-navy"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      New Password *
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-navy"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input-navy"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary-glow">
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Categories */}
          <div className="glass-card p-6 xl:col-span-12">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-100">
              <Tag className="h-4 w-4 text-cyan-400" /> Product Categories
            </h2>
            <form
              onSubmit={handleAddCategory}
              className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="input-navy"
                  placeholder="New category name *"
                  required
                />
              </div>
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="input-navy"
                  placeholder="Category description (optional)"
                />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="btn-primary-glow w-full">
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950/75 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Category Name</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Products</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-500/10">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-blue-500/5">
                      <td className="px-4 py-3 font-semibold text-slate-100">
                        {cat.name}
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {cat.description || "-"}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-300">
                        {cat._count?.products ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="btn-danger-soft px-2.5 py-1.5 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
