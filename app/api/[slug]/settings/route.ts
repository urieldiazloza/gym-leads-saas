import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireGymAdmin } from "@/lib/tenant-auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const auth = await requireGymAdmin(request, slug);
  if (!auth.success) return auth.response;

  const body = (await request.json()) as Record<string, unknown>;

  if (body.customName !== undefined) {
    const customName =
      typeof body.customName === "string" && body.customName.trim()
        ? body.customName.trim()
        : null;
    const { error } = await supabaseAdmin
      .from("gyms")
      .update({ custom_name: customName })
      .eq("id", auth.gym.id);

    if (error) {
      return NextResponse.json(
        { success: false, message: "No se pudo actualizar la configuracion." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ success: true });
}
