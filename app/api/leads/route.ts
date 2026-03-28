import { normalizeLeadPayload, saveLead, validateLeadPayload } from "@/lib/leads";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        success: false,
        message: "No se pudo leer el body de la solicitud.",
      },
      { status: 400 },
    );
  }

  const payload = normalizeLeadPayload(body);
  const errors = validateLeadPayload(payload);

  if (Object.keys(errors).length > 0) {
    return Response.json(
      {
        success: false,
        message: "Revisa los campos obligatorios.",
        errors,
      },
      { status: 400 },
    );
  }

  try {
    const lead = await saveLead(payload);

    return Response.json({
      success: true,
      message: "Lead recibido correctamente.",
      lead,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo guardar el lead en Supabase.";

    return Response.json(
      {
        success: false,
        message,
      },
      { status: 500 },
    );
  }
}
