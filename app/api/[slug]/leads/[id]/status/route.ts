import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/admin-auth";
import { getGymBySlug } from "@/lib/gyms";
import { isLeadStatus, updateLeadStatus, type LeadStatus } from "@/lib/leads";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;

  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) {
    return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
  }

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return NextResponse.json({ success: false, message: "Acceso denegado." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Body inválido." }, { status: 400 });
  }

  const status = body !== null && typeof body === "object" ? (body as { status?: unknown }).status : undefined;

  if (!isLeadStatus(status)) {
    return NextResponse.json({ success: false, message: "Status inválido." }, { status: 400 });
  }

  try {
    const lead = await updateLeadStatus(id, status as LeadStatus, gym.id);
    return NextResponse.json({ success: true, message: "Status actualizado.", lead });
  } catch {
    return NextResponse.json({ success: false, message: "No se pudo actualizar." }, { status: 500 });
  }
}
