import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";

export const SESSION_COOKIE_NAME = "aor_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: "user" | "admin";
  avatarUrl: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}

interface SessionPayload {
  sub: string;
  email: string;
  role: "user" | "admin";
}

declare global {
  var __ephemeralAuthSecret: string | undefined;
}

export function getAuthSecretBytes(): Uint8Array {
  let secret = process.env.AUTH_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable must be configured in production.");
    }
    if (!globalThis.__ephemeralAuthSecret) {
      // Deterministic per-process dev fallback so Edge proxy and Node server share it via env if set,
      // or warn clearly when AUTH_SECRET is missing.
      globalThis.__ephemeralAuthSecret = "dev-local-auth-secret-set-AUTH_SECRET-in-env";
    }
    secret = globalThis.__ephemeralAuthSecret;
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getAuthSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretBytes(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.email !== "string") return null;
    const role = payload.role === "admin" ? "admin" : "user";
    return {
      sub: payload.sub,
      email: payload.email,
      role,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: Pick<AuthUser, "id" | "email" | "role">): Promise<void> {
  const token = await signSessionToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_url, is_active, email_verified, created_at
       FROM users WHERE id = ?`
    )
    .get(verified.sub) as
    | {
        id: string;
        email: string;
        full_name: string;
        role: "user" | "admin";
        avatar_url: string | null;
        is_active: number;
        email_verified: number;
        created_at: string;
      }
    | undefined;

  if (!row || row.is_active !== 1) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    avatarUrl: row.avatar_url,
    isActive: row.is_active === 1,
    emailVerified: row.email_verified === 1,
    createdAt: row.created_at,
  };
}
