"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { ConfirmModal, ToastBanner } from "@/components/admin/AdminUiHelpers";
import {
  changeOwnPassword,
  createCmsUser,
  deleteCmsUser,
  getCmsUser,
  getCmsUsers,
  updateCmsUser,
  type CmsAdminUserRecord,
  type CmsUser,
} from "@/lib/cmsApi";
import { KeyRound, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";

export default function AdminUsersPage() {
  const [me, setMe] = useState<CmsUser | null>(null);
  const [users, setUsers] = useState<CmsAdminUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type?: "success" | "error" | "info";
  } | null>(null);

  // Change own password
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  // Create new user (SUPER_ADMIN only)
  const [createOpen, setCreateOpen] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<
    "SUPER_ADMIN" | "EDITOR" | "REVIEWER"
  >("EDITOR");
  const [creatingUser, setCreatingUser] = useState(false);

  // Password reset / delete modals
  const [resetTarget, setResetTarget] = useState<CmsAdminUserRecord | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");
  const [resetting, setResetting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CmsAdminUserRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const showNotice = (
    message: string,
    type: "success" | "error" | "info" = "success"
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const list = await getCmsUsers();
      setUsers(list);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Failed to load users",
        "error"
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    const current = getCmsUser();
    setMe(current);
    if (current?.role === "SUPER_ADMIN") {
      loadUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) {
      showNotice("New password must be at least 8 characters long.", "error");
      return;
    }
    if (newPw !== confirmPw) {
      showNotice("New password and confirmation do not match.", "error");
      return;
    }
    setSavingPw(true);
    try {
      await changeOwnPassword(currentPw, newPw);
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      showNotice("Your password has been updated.");
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Failed to update password",
        "error"
      );
    } finally {
      setSavingPw(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const created = await createCmsUser({
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
      });
      setUsers((prev) => [...prev, created]);
      setCreateOpen(false);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserRole("EDITOR");
      showNotice(`Created CMS account for ${created.email}`);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Failed to create user",
        "error"
      );
    } finally {
      setCreatingUser(false);
    }
  };

  const handleRoleChange = async (
    target: CmsAdminUserRecord,
    role: "SUPER_ADMIN" | "EDITOR" | "REVIEWER"
  ) => {
    try {
      const updated = await updateCmsUser(target.id, { role });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showNotice(`Updated role for ${updated.email} to ${updated.role}`);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Failed to update role",
        "error"
      );
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPasswordVal.length < 8) return;
    setResetting(true);
    try {
      await updateCmsUser(resetTarget.id, { password: resetPasswordVal });
      showNotice(`Password reset for ${resetTarget.email}`);
      setResetTarget(null);
      setResetPasswordVal("");
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Failed to reset password",
        "error"
      );
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCmsUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      showNotice(`Removed user "${deleteTarget.email}"`);
      setDeleteTarget(null);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "Failed to delete user",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      title="Users & Account Settings"
      subtitle="Manage your CMS password and administer editor or reviewer accounts."
    >
      <div className="space-y-6">
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

        {/* My Account & Change Password */}
        <section className="bg-white rounded-2xl border border-[#E5E8DA] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8DA] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#F0F5DF] text-[#046D2A] flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#252D02]">
                  My Account &amp; Password
                </h2>
                {me && (
                  <p className="text-xs text-[#535862]">
                    Signed in as <strong>{me.name}</strong> ({me.email}) · Role:{" "}
                    <span className="font-bold text-[#046D2A]">{me.role}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleChangePassword}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="px-5 py-2.5 rounded-full bg-[#046D2A] hover:bg-[#035822] text-white text-xs font-bold cursor-pointer disabled:opacity-60 shrink-0"
              >
                {savingPw ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>

        {/* SUPER_ADMIN User Management */}
        {me?.role === "SUPER_ADMIN" && (
          <section className="bg-white rounded-2xl border border-[#E5E8DA] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8DA] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#F0F5DF] text-[#046D2A] flex items-center justify-center">
                  <UserCog className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#252D02]">
                    CMS Users &amp; Roles
                  </h2>
                  <p className="text-xs text-[#535862]">
                    SUPER_ADMIN can create, promote/demote, reset passwords, or
                    remove accounts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8AC900] hover:bg-[#699A05] hover:text-white text-[#252D02] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add CMS User</span>
              </button>
            </div>

            {loadingUsers ? (
              <p className="text-xs text-[#535862] py-4">Loading user accounts...</p>
            ) : (
              <div className="overflow-x-auto border border-[#E5E8DA] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F8F0] border-b border-[#E5E8DA] text-[#535862] uppercase text-[11px]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Name</th>
                      <th className="px-4 py-3 font-bold">Email</th>
                      <th className="px-4 py-3 font-bold">Role</th>
                      <th className="px-4 py-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isSelf = u.id === me.id;
                      return (
                        <tr
                          key={u.id}
                          className="border-b border-[#E5E8DA] last:border-b-0"
                        >
                          <td className="px-4 py-3 font-bold text-[#252D02]">
                            <div className="flex items-center gap-1.5">
                              <span>{u.name}</span>
                              {isSelf && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F0F5DF] text-[#416102] text-[10px] font-bold">
                                  You
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#535862]">{u.email}</td>
                          <td className="px-4 py-3">
                            <select
                              disabled={isSelf}
                              value={u.role}
                              onChange={(e) =>
                                handleRoleChange(
                                  u,
                                  e.target.value as
                                    | "SUPER_ADMIN"
                                    | "EDITOR"
                                    | "REVIEWER"
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#E5E8DA] bg-white text-xs font-bold text-[#252D02] disabled:opacity-60"
                            >
                              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                              <option value="EDITOR">EDITOR</option>
                              <option value="REVIEWER">REVIEWER</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetPasswordVal("");
                                }}
                                className="px-3 py-1.5 rounded-lg border border-[#E5E8DA] bg-white hover:bg-[#F7F8F0] text-[#252D02] font-bold cursor-pointer"
                              >
                                Reset Password
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => setDeleteTarget(u)}
                                title={
                                  isSelf
                                    ? "Cannot delete your own account"
                                    : "Delete user"
                                }
                                className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Add User Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="bg-white rounded-2xl border border-[#E5E8DA] max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#046D2A]" />
              <h3 className="text-base font-extrabold text-[#252D02]">
                Add New CMS User
              </h3>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                Temporary Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                Role
              </label>
              <select
                value={newUserRole}
                onChange={(e) =>
                  setNewUserRole(
                    e.target.value as "SUPER_ADMIN" | "EDITOR" | "REVIEWER"
                  )
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm bg-white"
              >
                <option value="EDITOR">EDITOR (Edit &amp; Publish Reports)</option>
                <option value="REVIEWER">REVIEWER (Read-Only Review)</option>
                <option value="SUPER_ADMIN">
                  SUPER_ADMIN (Full Access + User Admin)
                </option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingUser}
                className="px-5 py-2 rounded-full bg-[#046D2A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {creatingUser ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPasswordSubmit}
            className="bg-white rounded-2xl border border-[#E5E8DA] max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-[#252D02]">
              Reset Password — {resetTarget.email}
            </h3>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#535862] mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={resetPasswordVal}
                onChange={(e) => setResetPasswordVal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E8DA] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-full border border-[#E5E8DA] bg-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="px-5 py-2 rounded-full bg-[#046D2A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {resetting ? "Saving..." : "Set New Password"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        variant="danger"
        loading={deleting}
        title="Delete CMS Account?"
        message={
          deleteTarget
            ? `Permanently delete user "${deleteTarget.name}" (${deleteTarget.email})? They will immediately lose CMS admin access.`
            : ""
        }
        confirmLabel="Delete User"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteUser}
      />
    </AdminShell>
  );
}
