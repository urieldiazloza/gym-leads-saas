import { NextRequest, NextResponse } from "next/server";
import { COOKIE_CONFIG } from "@/lib/admin-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const response = NextResponse.redirect(new URL(`/${slug}/admin/login`, request.url), { status: 303 });
  response.cookies.set({ ...COOKIE_CONFIG, value: "", maxAge: 0 });
  return response;
}
