import {
  isLeadStatus,
  updateLeadStatus,
  type LeadStatus,
} from "@/lib/leads";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        success: false,
        message: "El cuerpo de la solicitud debe ser JSON valido.",
      },
      { status: 400 },
    );
  }

  const status =
    body !== null && typeof body === "object"
      ? (body as { status?: unknown }).status
      : undefined;

  if (!isLeadStatus(status)) {
    return Response.json(
      {
        success: false,
        message: "Status invalido.",
      },
      { status: 400 },
    );
  }

  try {
    const lead = await updateLeadStatus(id, status as LeadStatus);

    return Response.json({
      success: true,
      message: "Status actualizado correctamente.",
      lead,
    });
  } catch {
    return Response.json(
      {
        success: false,
        message: "No se pudo actualizar el status del lead.",
      },
      { status: 500 },
    );
  }
}
