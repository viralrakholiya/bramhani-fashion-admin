"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import { cuidIdSchema } from "@/lib/validation";
import { addSubscriber, deleteSubscriber } from "@/services/subscribers";

const emailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export async function addSubscriberAction(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "subscribers" });
    const parsed = emailSchema.safeParse({ email });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid email address",
      };
    }
    await addSubscriber(parsed.data.email);
    revalidatePath("/subscribers");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to add subscriber.",
    };
  }
}

export async function deleteSubscriberAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "subscribers" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid subscriber ID." };
    }
    await deleteSubscriber(parsedId.data);
    revalidatePath("/subscribers");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to delete subscriber.",
    };
  }
}
