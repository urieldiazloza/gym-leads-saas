import { processPendingFollowUps } from "@/lib/leads";

function buildResponseMessage(input: {
  processedCount: number;
  failedCount: number;
}) {
  if (input.processedCount === 0 && input.failedCount === 0) {
    return "No habia leads pendientes de seguimiento.";
  }

  if (input.processedCount > 0 && input.failedCount === 0) {
    return "Seguimientos procesados correctamente.";
  }

  if (input.processedCount > 0) {
    return "Seguimientos procesados con errores parciales.";
  }

  return "No se completaron seguimientos. Revisa los errores registrados.";
}

export async function POST() {
  try {
    const result = await processPendingFollowUps();

    return Response.json({
      success: true,
      message: buildResponseMessage(result),
      ...result,
    });
  } catch {
    return Response.json(
      {
        success: false,
        message: "No se pudieron procesar los seguimientos.",
      },
      { status: 500 },
    );
  }
}
