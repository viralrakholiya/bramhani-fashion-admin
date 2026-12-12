"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  cuidIdSchema,
  idListSchema,
  optionalSafeImageUrlSchema,
  safeLinkSchema,
} from "@/lib/validation";
import {
  createMenuItem,
  deleteMenuItem,
  reorderMenuItems,
  updateMenuItem,
} from "@/services/menus";

const menuItemSchema = z.object({
  menuId: cuidIdSchema,
  parentId: cuidIdSchema.nullable().optional(),
  label: z.string().trim().min(1, "Label is required").max(80),
  link: safeLinkSchema.refine((v) => v.length > 0, "Link is required"),
  image: optionalSafeImageUrlSchema,
});

export async function saveMenuItemAction(
  id: string | null,
  input: z.input<typeof menuItemSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "menus" });
    const parsed = menuItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid menu item data",
      };
    }

    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid menu item ID." };
      }
      await updateMenuItem(parsedId.data, {
        label: parsed.data.label,
        link: parsed.data.link,
        image: parsed.data.image,
      });
    } else {
      await createMenuItem(parsed.data);
    }

    revalidatePath("/menus");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save menu item.",
    };
  }
}

export async function reorderMenuItemsAction(
  orderedIds: string[]
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "menus" });
    const parsedIds = idListSchema.safeParse(orderedIds);
    if (!parsedIds.success) {
      return { ok: false, error: "Invalid menu reorder payload." };
    }
    await reorderMenuItems(parsedIds.data);
    revalidatePath("/menus");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reorder items.",
    };
  }
}

export async function deleteMenuItemAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "menus" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid menu item ID." };
    }
    await deleteMenuItem(parsedId.data);
    revalidatePath("/menus");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete menu item.",
    };
  }
}
