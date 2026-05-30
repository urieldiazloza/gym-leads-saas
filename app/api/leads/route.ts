export async function POST() {
  return Response.json(
    { success: false, message: "Usa /api/<slug>/leads" },
    { status: 410 },
  );
}
