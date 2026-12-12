"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  booleanFlagSchema,
  cuidIdSchema,
  optionalSafeImageUrlSchema,
} from "@/lib/validation";
import {
  createTestimonial,
  deleteTestimonial,
  toggleTestimonialActive,
  updateTestimonial,
} from "@/services/testimonials";

const testimonialSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(120),
  text: z.string().trim().min(1, "Testimonial text is required").max(1200),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  image: optionalSafeImageUrlSchema,
  isActive: z.boolean().default(true),
});

export async function saveTestimonialAction(
  id: string | null,
  input: z.input<typeof testimonialSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "testimonials" });
    const parsed = testimonialSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid testimonial data",
      };
    }

    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid testimonial ID." };
      }
      await updateTestimonial(parsedId.data, parsed.data);
    } else {
      await createTestimonial(parsed.data);
    }

    revalidatePath("/testimonials");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save testimonial.",
    };
  }
}

export async function toggleTestimonialActiveAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "testimonials" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid testimonial toggle request." };
    }
    await toggleTestimonialActive(parsedId.data, parsedFlag.data);
    revalidatePath("/testimonials");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update testimonial.",
    };
  }
}

export async function deleteTestimonialAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "testimonials" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid testimonial ID." };
    }
    await deleteTestimonial(parsedId.data);
    revalidatePath("/testimonials");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to delete testimonial.",
    };
  }
}
