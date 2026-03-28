import { timingSafeEqual } from "node:crypto";

import { getFollowUpSchedulerSecret } from "@/lib/follow-up-config";
import { processPendingFollowUps } from "@/lib/leads";

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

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

function isAuthorized(request: Request) {
  const secret = getFollowUpSchedulerSecret();

  if (!secret) {
    return false;
  }

  const authorization = request.headers.get("authorization") ?? "";
  const bearerToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  const headerSecret = request.headers.get("x-scheduler-secret")?.trim() ?? "";
  const candidate = bearerToken || headerSecret;

  if (!candidate) {
    return false;
  }

  return safeEqual(candidate, secret);
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json(
      {
        success: false,
        message: "No autorizado.",
      },
      { status: 401 },
    );
  }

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
