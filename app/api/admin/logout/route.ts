import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ success: false, message: "Usa /<slug>/admin/logout" }, { status: 410 });
}
