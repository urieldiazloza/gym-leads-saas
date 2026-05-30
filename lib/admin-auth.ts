import { createHmac, timingSafeEqual } from "crypto";

const _SESSION_SECRET_RAW = process.env.ADMIN_SESSION_SECRET;
if (!_SESSION_SECRET_RAW) {
  throw new Error("Missing ADMIN_SESSION_SECRET environment variable");
}
const SESSION_SECRET: string = _SESSION_SECRET_RAW;
const COOKIE_NAME = "admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 horas

function sign(payload: string): string {
  return createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
}

export function createSessionToken(gymId: string): string {
  const ts = Date.now().toString();
  const payload = `${gymId}:${ts}`;
  const sig = sign(payload);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export type SessionPayload = { gymId: string };

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf-8");
    const lastDot = decoded.lastIndexOf(".");
    if (lastDot === -1) return null;

    const payload = decoded.slice(0, lastDot);
    const sig = decoded.slice(lastDot + 1);

    const expectedSig = sign(payload);
    const sigBuf = Buffer.from(sig);
    const expectedSigBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedSigBuf.length || !timingSafeEqual(sigBuf, expectedSigBuf)) return null;

    const colonIdx = payload.indexOf(":");
    if (colonIdx === -1) return null;
    const gymId = payload.slice(0, colonIdx);
    const ts = payload.slice(colonIdx + 1);

    if (!gymId || !ts) return null;
    if (Date.now() - Number(ts) > SESSION_TTL_MS) return null;

    return { gymId };
  } catch {
    return null;
  }
}

export const COOKIE_CONFIG = {
  name: COOKIE_NAME,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};
