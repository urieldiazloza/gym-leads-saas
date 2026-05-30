import { NextRequest, NextResponse } from "next/server";
import { verifyGymPassword } from "@/lib/gyms";
import { createSessionToken, COOKIE_CONFIG } from "@/lib/admin-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const form = await request.formData();
  const password = form.get("password");

  if (typeof password !== "string") {
    return NextResponse.redirect(new URL(`/${slug}/admin/login?error=1`, request.url), { status: 303 });
  }

  const gym = await verifyGymPassword(slug, password);
  if (!gym) {
    return NextResponse.redirect(new URL(`/${slug}/admin/login?error=1`, request.url), { status: 303 });
  }

  const token = createSessionToken(gym.id);
  const response = NextResponse.redirect(new URL(`/${slug}/admin`, request.url), { status: 303 });
  response.cookies.set({ ...COOKIE_CONFIG, value: token });
  return response;
}
