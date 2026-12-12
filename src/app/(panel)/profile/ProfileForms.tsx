"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, KeyRound, UserCheck } from "lucide-react";
import { Button, Input, toast } from "@/components/ui";
import { updatePasswordAction, updateProfileNameAction } from "./actions";

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Must contain at least one letter")
      .regex(/[0-9]/, "Must contain at least one number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export function ProfileForms({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [showPasswords, setShowPasswords] = React.useState(false);

  const nameForm = useForm<z.infer<typeof nameSchema>>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: initialName },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const handleNameSubmit = async (values: z.infer<typeof nameSchema>) => {
    const res = await updateProfileNameAction(values);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Profile name updated");
    router.refresh();
  };

  const handlePasswordSubmit = async (
    values: z.infer<typeof passwordSchema>
  ) => {
    const res = await updatePasswordAction(values);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Password updated successfully");
    passwordForm.reset();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-6 shadow-admin-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-admin-md bg-admin-surface-muted text-admin-fg">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-admin-fg">
              Display Name
            </h2>
            <p className="text-xs text-admin-fg-muted">
              Update how your name appears in the admin panel
            </p>
          </div>
        </div>

        <form
          onSubmit={nameForm.handleSubmit(handleNameSubmit)}
          className="space-y-4"
        >
          <Input
            label="Full name"
            error={nameForm.formState.errors.name?.message}
            {...nameForm.register("name")}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              loading={nameForm.formState.isSubmitting}
            >
              Save Name
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-6 shadow-admin-sm space-y-5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-admin-md bg-admin-surface-muted text-admin-fg">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-admin-fg">
                Change Password
              </h2>
              <p className="text-xs text-admin-fg-muted">
                Use at least 8 characters with letters and numbers
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-admin-fg-muted hover:text-admin-fg cursor-pointer"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Hide
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Show
              </>
            )}
          </button>
        </div>

        <form
          onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}
          className="space-y-4"
        >
          <Input
            label="Current password"
            type={showPasswords ? "text" : "password"}
            autoComplete="current-password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register("currentPassword")}
          />
          <Input
            label="New password"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register("newPassword")}
          />
          <Input
            label="Confirm new password"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register("confirmPassword")}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              loading={passwordForm.formState.isSubmitting}
            >
              Update Password
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
