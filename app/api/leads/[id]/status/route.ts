export async function PATCH() {
  return Response.json(
    { success: false, message: "Usa /api/<slug>/leads/<id>/status" },
    { status: 410 },
  );
}
