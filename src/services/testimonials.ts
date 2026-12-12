import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";

export interface TestimonialItem {
  id: string;
  name: string;
  text: string;
  rating: number;
  image: string | null;
  isActive: boolean;
}

export interface TestimonialSaveInput {
  name: string;
  text: string;
  rating: number;
  image?: string | null;
  isActive: boolean;
}

export async function listTestimonials(): Promise<TestimonialItem[]> {
  return prisma.testimonial.findMany({
    orderBy: [{ isActive: "desc" }, { id: "desc" }],
  });
}

export async function createTestimonial(input: TestimonialSaveInput) {
  const created = await prisma.testimonial.create({
    data: {
      name: input.name.trim(),
      text: input.text.trim(),
      rating: Math.min(5, Math.max(1, Math.floor(input.rating))),
      image: input.image?.trim() || null,
      isActive: input.isActive,
    },
  });
  await revalidateStorefront(["testimonials", "homepage"]);
  return created;
}

export async function updateTestimonial(
  id: string,
  input: TestimonialSaveInput
) {
  const updated = await prisma.testimonial.update({
    where: { id },
    data: {
      name: input.name.trim(),
      text: input.text.trim(),
      rating: Math.min(5, Math.max(1, Math.floor(input.rating))),
      image: input.image?.trim() || null,
      isActive: input.isActive,
    },
  });
  await revalidateStorefront(["testimonials", "homepage"]);
  return updated;
}

export async function toggleTestimonialActive(id: string, isActive: boolean) {
  const updated = await prisma.testimonial.update({
    where: { id },
    data: { isActive },
  });
  await revalidateStorefront(["testimonials", "homepage"]);
  return updated;
}

export async function deleteTestimonial(id: string) {
  await prisma.testimonial.delete({ where: { id } });
  await revalidateStorefront(["testimonials", "homepage"]);
}
