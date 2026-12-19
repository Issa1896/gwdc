import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { TransportRole, TransportUserPublic } from "@/data/transport/types";

export const TRANSPORT_SESSION_COOKIE = "gwdc_transport_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

function getAuthSecret(): string {
  return (
    process.env.TRANSPORT_AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "gwdc-transport-sovereign-key-2026-bissau"
  );
}

/** Gera hash seguro com scrypt + salt aleatório (sem dependências externas). */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

/** Verifica senha contra hash armazenado usando comparação em tempo constante. */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHex] = parts;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(originalHex, "hex");
  const b = Buffer.from(derivedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface TransportSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: TransportRole;
  phone: string;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(input: string): string {
  const padded = input + "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

/** Assina token JWT-like compacto com HMAC-SHA256. */
export function signTransportToken(user: Pick<TransportUserPublic, "id" | "email" | "name" | "role" | "phone">): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "GW-TRANS" }));
  const payload: TransportSessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    phone: user.phone,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${payloadB64}`;
  const sig = base64UrlEncode(crypto.createHmac("sha256", getAuthSecret()).update(data).digest());
  return `${data}.${sig}`;
}

/** Verifica e decodifica token de sessão. */
export function verifyTransportToken(token: string): TransportSessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const data = `${headerB64}.${payloadB64}`;
    const expectedSig = base64UrlEncode(crypto.createHmac("sha256", getAuthSecret()).update(data).digest());

    const a = Buffer.from(sigB64);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(base64UrlDecode(payloadB64)) as TransportSessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Extrai sessão autenticada de cookie HttpOnly ou header Authorization Bearer. */
export function getSessionFromRequest(req: NextRequest): TransportSessionPayload | null {
  const cookieToken = req.cookies.get(TRANSPORT_SESSION_COOKIE)?.value;
  if (cookieToken) {
    const verified = verifyTransportToken(cookieToken);
    if (verified) return verified;
  }
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return verifyTransportToken(authHeader.slice(7));
  }
  return null;
}

/** Anexa cookie HttpOnly de sessão na resposta. */
export function attachSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(TRANSPORT_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}

/** Limpa cookie de sessão na resposta. */
export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(TRANSPORT_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export function isAdminRole(role?: TransportRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN_OPERADOR";
}

export function isStaffRole(role?: TransportRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN_OPERADOR" || role === "FISCAL_EMBARQUE";
}

export function maskApiKey(key?: string | null): string {
  if (!key || key.trim().length === 0) return "";
  const clean = key.trim();
  if (clean.length <= 8) return "••••••••";
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}
