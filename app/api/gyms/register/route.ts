import { NextRequest, NextResponse } from "next/server";
import { registerGym, validateGymRegisterPayload } from "@/lib/gyms";
import { createSessionToken, COOKIE_CONFIG } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const payload = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    slug: typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "",
    ownerEmail: typeof body.ownerEmail === "string" ? body.ownerEmail.trim() : "",
    password: typeof body.password === "string" ? body.password : "",
  };

  const errors = validateGymRegisterPayload(payload);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ success: false, errors }, { status: 400 });
  }

  try {
    const gym = await registerGym(payload);
    const token = createSessionToken(gym.id);

    const response = NextResponse.json({
      success: true,
      slug: gym.slug,
      redirectTo: `/${gym.slug}/admin`,
    });
    response.cookies.set({ ...COOKIE_CONFIG, value: token });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error al registrar.";
    return NextResponse.json({ success: false, message }, { status: 409 });
  }
}
