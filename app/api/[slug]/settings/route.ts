import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/admin-auth";
import { getGymBySlug } from "@/lib/gyms";
import { supabaseAdmin } from "@/lib/supabase";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) return NextResponse.json({ success: false }, { status: 401 });

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  const body = (await request.json()) as Record<string, unknown>;

  if (body.customName !== undefined) {
    const customName =
      typeof body.customName === "string" && body.customName.trim()
        ? body.customName.trim()
        : null;
    await supabaseAdmin.from("gyms").update({ custom_name: customName }).eq("id", gym.id);
  }

  return NextResponse.json({ success: true });
}
