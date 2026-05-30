import { NextRequest, NextResponse } from "next/server";
import { getGymBySlug } from "@/lib/gyms";
import { normalizeLeadPayload, saveLead, validateLeadPayload } from "@/lib/leads";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const gym = await getGymBySlug(slug);
  if (!gym) {
    return NextResponse.json({ success: false, message: "Gimnasio no encontrado." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Body inválido." }, { status: 400 });
  }

  const payload = normalizeLeadPayload(body);
  const errors = validateLeadPayload(payload);

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ success: false, message: "Revisa los campos obligatorios.", errors }, { status: 400 });
  }

  try {
    const lead = await saveLead(payload, gym.id);
    return NextResponse.json({ success: true, message: "Lead recibido correctamente.", lead });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar el lead.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
