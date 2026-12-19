import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://gwdigitalcompany.com").replace(/\/$/, "");

/**
 * robots.txt dinâmico para Google, Bing e demais motores de busca.
 * Libera o site institucional, setores, produtos e blog/notícias; protege rotas internas e APIs.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/login"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
