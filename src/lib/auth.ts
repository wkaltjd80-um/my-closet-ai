import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "my_closet_pin_session";

export function isPinEnabled(): boolean {
  return Boolean(process.env.APP_PIN && process.env.APP_PIN.trim().length > 0);
}

function getExpectedToken(): string {
  const pin = (process.env.APP_PIN || "").trim();
  return crypto
    .createHmac("sha256", `my-closet-ai-v1:${pin}`)
    .update("authorized-owner")
    .digest("hex");
}

export function verifyPinInput(input: string): boolean {
  if (!isPinEnabled()) return true;
  const expected = (process.env.APP_PIN || "").trim();
  const a = Buffer.from(input.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAuthenticated(): Promise<boolean> {
  if (!isPinEnabled()) return true;
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = getExpectedToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function setAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, getExpectedToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90, // 90 days for personal device convenience
  });
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
