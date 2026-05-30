export async function POST() {
  return Response.json(
    { success: false, message: "Usa /api/<slug>/follow-up" },
    { status: 410 },
  );
}
