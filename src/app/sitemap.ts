import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/data/products";
import { listBlogPosts } from "@/lib/blog/repository";

export const dynamic = "force-dynamic";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://gwdigitalcompany.com").replace(/\/$/, "");

const STATIC_PAGES = [
  { path: "", priority: 1.0, changeFrequency: "daily" as const },
  { path: "/sobre", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/solucoes", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/produtos", priority: 0.95, changeFrequency: "weekly" as const },
  { path: "/mvps", priority: 0.85, changeFrequency: "weekly" as const },
  { path: "/blog", priority: 0.95, changeFrequency: "daily" as const },
  { path: "/parceiros", priority: 0.75, changeFrequency: "monthly" as const },
  { path: "/carreiras", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/contato", priority: 0.8, changeFrequency: "monthly" as const },
  // Verticais / Setores
  { path: "/governo-digital", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/educacao", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/saude", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/justica", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/banco-digital", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/empresas", priority: 0.85, changeFrequency: "monthly" as const },
  { path: "/transporte", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/meio-ambiente", priority: 0.85, changeFrequency: "monthly" as const },
];

/**
 * Sitemap XML dinâmico (/sitemap.xml) para indexação automática no Google Search Console e Bing.
 * Inclui automaticamente todas as notícias publicadas pelo Painel Administrativo do Blog.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const { posts } = await listBlogPosts({ includeDrafts: false });

  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  const productEntries: MetadataRoute.Sitemap = PRODUCTS.map((prod) => ({
    url: `${SITE_URL}/produtos/${prod.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const blogEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt || post.publishedAt),
    changeFrequency: "weekly",
    priority: post.featured ? 0.9 : 0.8,
  }));

  return [...staticEntries, ...productEntries, ...blogEntries];
}
