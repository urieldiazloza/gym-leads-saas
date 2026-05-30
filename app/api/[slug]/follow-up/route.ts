import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/admin-auth";
import { getGymBySlug } from "@/lib/gyms";
import { processPendingFollowUps } from "@/lib/leads";

function buildResponseMessage(input: { processedCount: number; failedCount: number }) {
  if (input.processedCount === 0 && input.failedCount === 0) return "No había leads pendientes de seguimiento.";
  if (input.processedCount > 0 && input.failedCount === 0) return "Seguimientos procesados correctamente.";
  if (input.processedCount > 0) return "Seguimientos procesados con errores parciales.";
  return "No se completaron seguimientos. Revisa los errores registrados.";
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;
  if (!session) {
    return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
  }

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return NextResponse.json({ success: false, message: "Acceso denegado." }, { status: 403 });
  }

  try {
    const result = await processPendingFollowUps(gym.id, gym);
    return NextResponse.json({ success: true, message: buildResponseMessage(result), ...result });
  } catch {
    return NextResponse.json({ success: false, message: "No se pudieron procesar los seguimientos." }, { status: 500 });
  }
}
