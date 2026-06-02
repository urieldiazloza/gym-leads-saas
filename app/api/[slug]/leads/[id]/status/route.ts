import { NextRequest, NextResponse } from "next/server";
import { isLeadStatus, updateLeadStatus, type LeadStatus } from "@/lib/leads";
import { requireGymAdmin } from "@/lib/tenant-auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;

  const auth = await requireGymAdmin(request, slug);
  if (!auth.success) return auth.response;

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
    const lead = await updateLeadStatus(id, status as LeadStatus, auth.gym.id);
    return NextResponse.json({ success: true, message: "Status actualizado.", lead });
  } catch {
    return NextResponse.json({ success: false, message: "No se pudo actualizar." }, { status: 500 });
  }
}
