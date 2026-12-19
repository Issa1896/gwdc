import { NextRequest, NextResponse } from "next/server";

const TRANSPORT_PREFIX = "/app/gw-transport";

const BYPASS_PREFIXES = [
  "/_next",
  "/api",
  "/images",
  "/healthz",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/robots.txt",
  "/sitemap.xml",
];

const STATIC_EXT_REGEX = /\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|map|woff|woff2|ttf|eot|txt|xml|json)$/i;

function isTransportSubdomainHost(hostHeader: string | null): boolean {
  if (!hostHeader) return false;
  const hostname = hostHeader.split(":")[0].toLowerCase().trim();
  return (
    hostname === "transportes.gwdigitalcompany.com" ||
    hostname === "transportes.gwdigital.company" ||
    hostname === "transportes.localhost" ||
    hostname.startsWith("transportes.")
  );
}

/**
 * Middleware multi-subdomínio GWDC.
 * Roteia `transportes.gwdigitalcompany.com/*` diretamente para o ecossistema `/app/gw-transport/*`,
 * mantendo URLs limpas no subdomínio (`/`, `/login`, `/cadastro`, `/bilhetes`, `/frota`, `/admin`, etc.)
 * e preservando o acesso normal em `gwdigitalcompany.com/app/gw-transport/*`.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    BYPASS_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    STATIC_EXT_REGEX.test(pathname)
  ) {
    return NextResponse.next();
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!isTransportSubdomainHost(host)) {
    return NextResponse.next();
  }

  // Se alguém acessar /app/gw-transport/... diretamente pelo subdomínio, canonicaliza para a URL limpa
  if (pathname === TRANSPORT_PREFIX || pathname.startsWith(`${TRANSPORT_PREFIX}/`)) {
    const cleanPath = pathname.slice(TRANSPORT_PREFIX.length) || "/";
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = cleanPath;
    redirectUrl.search = search;
    return NextResponse.redirect(redirectUrl);
  }

  // Rewrite interno para /app/gw-transport/...
  const targetPath = pathname === "/" ? TRANSPORT_PREFIX : `${TRANSPORT_PREFIX}${pathname}`;
  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname = targetPath;
  rewriteUrl.search = search;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-gw-subdomain", "transportes");

  const response = NextResponse.rewrite(rewriteUrl, {
    request: { headers: requestHeaders },
  });
  response.headers.set("x-gw-subdomain", "transportes");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|images/|api/).*)",
  ],
};
