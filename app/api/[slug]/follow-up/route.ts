import { NextRequest, NextResponse } from "next/server";
import { processPendingFollowUps } from "@/lib/leads";
import { requireGymAdmin } from "@/lib/tenant-auth";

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

  const auth = await requireGymAdmin(request, slug);
  if (!auth.success) return auth.response;

  try {
    const result = await processPendingFollowUps(auth.gym.id, auth.gym);
    return NextResponse.json({ success: true, message: buildResponseMessage(result), ...result });
  } catch {
    return NextResponse.json({ success: false, message: "No se pudieron procesar los seguimientos." }, { status: 500 });
  }
}
