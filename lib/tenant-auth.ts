import { NextRequest, NextResponse } from "next/server";

import { verifySessionToken } from "@/lib/admin-auth";
import { getGymBySlug, type Gym } from "@/lib/gyms";

export type TenantAuthResult =
  | { success: true; gym: Gym }
  | { success: false; response: NextResponse };

export async function requireGymAdmin(
  request: NextRequest,
  slug: string,
): Promise<TenantAuthResult> {
  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;

  if (!session) {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, message: "No autorizado." },
        { status: 401 },
      ),
    };
  }

  const gym = await getGymBySlug(slug);
  if (!gym || gym.id !== session.gymId) {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, message: "Acceso denegado." },
        { status: 403 },
      ),
    };
  }

  return { success: true, gym };
}
