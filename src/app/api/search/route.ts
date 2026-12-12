import { NextResponse } from "next/server";
import { AuthorizationError, requireActionPermission } from "@/lib/permissions";
import { runGlobalSearch } from "@/services/search";

export async function GET(request: Request) {
  try {
    const admin = await requireActionPermission();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";

    const results = await runGlobalSearch(q, admin.role);
    return NextResponse.json(results, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.code === "UNAUTHENTICATED" ? 401 : 403 }
      );
    }
    return NextResponse.json(
      { error: "Search failed." },
      { status: 500 }
    );
  }
}
