"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AdminRole } from "@prisma/client";
import { KeyRound, Plus, ShieldCheck, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
  type BadgeVariant,
} from "@/components/ui";
import type { AdminUserItem } from "@/services/settings";
import {
  createAdminAction,
  deleteAdminAction,
  resetAdminPasswordAction,
  toggleAdminActiveAction,
  updateAdminRoleAction,
} from "./actions";

const ROLE_VARIANT: Record<AdminRole, BadgeVariant> = {
  OWNER: "accent",
  MANAGER: "info",
  STAFF: "neutral",
};

export function AdminsTab({
  admins,
  currentAdminId,
}: {
  admins: AdminUserItem[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newEmail, setNewEmail] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [newRole, setNewRole] = React.useState<AdminRole>(AdminRole.STAFF);

  const [resetTarget, setResetTarget] = React.useState<AdminUserItem | null>(
    null
  );
  const [resetPassword, setResetPassword] = React.useState("");

  const [deleteTarget, setDeleteTarget] = React.useState<AdminUserItem | null>(
    null
  );
  const [busy, setBusy] = React.useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await createAdminAction({
      name: newName,
      email: newEmail,
      password: newPassword,
      role: newRole,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Created admin ${newEmail}`);
    setCreateOpen(false);
    setNewName("");
    setNewEmail("");
    setNewPassword("");
    setNewRole(AdminRole.STAFF);
    router.refresh();
  };

  const handleRoleChange = async (admin: AdminUserItem, role: AdminRole) => {
    setBusy(true);
    const res = await updateAdminRoleAction(admin.id, role);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Updated ${admin.name}'s role to ${role}`);
    router.refresh();
  };

  const handleToggleActive = async (admin: AdminUserItem, next: boolean) => {
    setBusy(true);
    const res = await toggleAdminActiveAction(admin.id, next);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`${admin.name} ${next ? "enabled" : "disabled"}`);
    router.refresh();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    const res = await resetAdminPasswordAction(resetTarget.id, resetPassword);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Password reset for ${resetTarget.email}`);
    setResetTarget(null);
    setResetPassword("");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await deleteAdminAction(deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Removed ${deleteTarget.email}`);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-admin-fg">
            Administrator Accounts
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Create team accounts, assign roles (OWNER, MANAGER, STAFF), reset
            passwords, and manage access.
          </p>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          New Admin User
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Admin</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {admins.map((a) => {
            const isSelf = a.id === currentAdminId;
            return (
              <TableRow key={a.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-admin-fg">{a.name}</span>
                    {isSelf && <Badge variant="info">You</Badge>}
                  </div>
                  <p className="text-xs text-admin-fg-muted">{a.email}</p>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant={ROLE_VARIANT[a.role]}>
                      <ShieldCheck className="h-3 w-3" />
                      {a.role}
                    </Badge>
                    <select
                      aria-label={`Role for ${a.name}`}
                      disabled={busy || isSelf}
                      value={a.role}
                      onChange={(e) =>
                        handleRoleChange(a, e.target.value as AdminRole)
                      }
                      className="h-8 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg disabled:opacity-50"
                    >
                      <option value={AdminRole.OWNER}>OWNER</option>
                      <option value={AdminRole.MANAGER}>MANAGER</option>
                      <option value={AdminRole.STAFF}>STAFF</option>
                    </select>
                  </div>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={a.isActive}
                    disabled={busy || isSelf}
                    onCheckedChange={(checked) =>
                      handleToggleActive(a, checked)
                    }
                    label={a.isActive ? "Active" : "Disabled"}
                  />
                </TableCell>
                <TableCell className="text-xs text-admin-fg-muted">
                  {new Date(a.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setResetTarget(a);
                        setResetPassword("");
                      }}
                      leftIcon={<KeyRound className="h-3.5 w-3.5" />}
                    >
                      Reset Password
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={busy || isSelf}
                      aria-label={`Delete ${a.name}`}
                      onClick={() => setDeleteTarget(a)}
                      className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Admin User"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-admin-form" loading={busy}>
              Create Admin
            </Button>
          </>
        }
      >
        <form
          id="create-admin-form"
          onSubmit={handleCreate}
          className="space-y-4"
        >
          <Input
            label="Full name"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Team Member Name"
          />
          <Input
            label="Email address"
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="staff@example.com"
          />
          <Select
            label="Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as AdminRole)}
            options={[
              { label: "STAFF (Orders & Products only)", value: AdminRole.STAFF },
              {
                label: "MANAGER (All modules except Settings & Admins)",
                value: AdminRole.MANAGER,
              },
              { label: "OWNER (Full access)", value: AdminRole.OWNER },
            ]}
          />
          <Input
            label="Initial password"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            hint="At least 8 characters with letters and numbers."
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset password for ${resetTarget?.name}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="reset-pwd-form" loading={busy}>
              Update Password
            </Button>
          </>
        }
      >
        <form id="reset-pwd-form" onSubmit={handleResetPassword}>
          <Input
            label="New password"
            type="password"
            required
            value={resetPassword}
            onChange={(e) => setResetPassword(e.target.value)}
            hint="At least 8 characters with letters and numbers."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title={`Delete admin "${deleteTarget?.name}"?`}
        description="This permanently removes their login credentials. You cannot delete the last active OWNER."
        confirmLabel="Delete Admin"
      />
    </div>
  );
}
