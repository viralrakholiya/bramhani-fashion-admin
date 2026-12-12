import { NextResponse } from "next/server";
import { AuthorizationError, requireActionPermission } from "@/lib/permissions";
import { saveUploadedImage, UploadValidationError } from "@/lib/upload";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "general");

    if (folder === "products") {
      await requireActionPermission({ module: "products" });
    } else {
      await requireActionPermission({ roles: ["OWNER", "MANAGER"] });
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    const result = await saveUploadedImage(file, folder);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.code === "UNAUTHENTICATED" ? 401 : 403 }
      );
    }
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("Upload failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}
