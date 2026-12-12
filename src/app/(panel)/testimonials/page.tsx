import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listTestimonials } from "@/services/testimonials";
import { TestimonialsClient } from "./TestimonialsClient";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  const access = await requireModulePage("testimonials");
  if (!access.allowed) {
    return (
      <AccessDenied role={access.admin.role} moduleName="Testimonials" />
    );
  }

  const testimonials = await listTestimonials();
  return <TestimonialsClient testimonials={testimonials} />;
}
