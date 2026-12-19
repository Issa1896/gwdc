import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const BLOG_ADMIN_COOKIE = "gwdc_blog_admin_session";
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export interface BlogAdminSession {
  email: string;
  name: string;
  role: "ADMIN_EDITORIAL";
  exp: number;
}

function getSecret(): string {
  return (
    process.env.BLOG_ADMIN_SECRET ||
    process.env.TRANSPORT_AUTH_SECRET ||
    "gwdc-blog-cms-sovereign-key-2026"
  );
}

function b64u(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromB64u(input: string): string {
  const padded = input + "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

export function verifyBlogAdminCredentials(email: string, password: string): { ok: true; name: string; email: string } | { ok: false } {
  const normalized = email.trim().toLowerCase();
  const envEmail = (process.env.ADMIN_BLOG_EMAIL || "admin@gwdigitalcompany.com").trim().toLowerCase();
  const envPass = process.env.ADMIN_BLOG_PASSWORD || "Admin@2026";

  const allowed = [
    { email: envEmail, pass: envPass, name: "Direção Editorial GWDC" },
    { email: "admin@gwdigitalcompany.com", pass: envPass, name: "Administrador GWDC" },
    { email: "admin@transportes.gwdigitalcompany.com", pass: "Admin@2026", name: "Issa Djassi (Admin Geral)" },
    { email: "redacao@gwdigitalcompany.com", pass: envPass, name: "Redação GW Digital Company" },
  ];

  const matched = allowed.find((a) => a.email === normalized && a.pass === password);
  if (!matched) return { ok: false };
  return { ok: true, name: matched.name, email: matched.email };
}

export function signBlogAdminToken(user: { email: string; name: string }): string {
  const header = b64u(JSON.stringify({ alg: "HS256", typ: "GW-BLOG" }));
  const payload: BlogAdminSession = {
    email: user.email,
    name: user.name,
    role: "ADMIN_EDITORIAL",
    exp: Math.floor(Date.now() / 1000) + TTL_SECONDS,
  };
  const body = `${header}.${b64u(JSON.stringify(payload))}`;
  const sig = b64u(crypto.createHmac("sha256", getSecret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyBlogAdminToken(token: string): BlogAdminSession | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [h, p, s] = parts;
    const expected = b64u(crypto.createHmac("sha256", getSecret()).update(`${h}.${p}`).digest());
    const a = Buffer.from(s);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(fromB64u(p)) as BlogAdminSession;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getBlogAdminFromRequest(req: NextRequest): BlogAdminSession | null {
  const cookieToken = req.cookies.get(BLOG_ADMIN_COOKIE)?.value;
  if (cookieToken) {
    const decoded = verifyBlogAdminToken(cookieToken);
    if (decoded) return decoded;
  }
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return verifyBlogAdminToken(authHeader.slice(7));
  }
  return null;
}

export function attachBlogAdminCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(BLOG_ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL_SECONDS,
  });
  return res;
}

export function clearBlogAdminCookie(res: NextResponse): NextResponse {
  res.cookies.set(BLOG_ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
