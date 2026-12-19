import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { signBlogAdminToken, verifyBlogAdminCredentials, verifyBlogAdminToken } from "@/lib/blog/auth";
import {
  createBlogPost,
  deleteBlogPost,
  estimateReadTime,
  getBlogPostBySlug,
  listBlogPosts,
  slugifyTitle,
  updateBlogPost,
} from "@/lib/blog/repository";

describe("Blog CMS & SEO Técnico (Sitemap, Robots, Editorial)", () => {
  it("gera slugs SEO limpos e tempo estimado de leitura", () => {
    expect(slugifyTitle("Lançamento do GW Transport na Guiné-Bissau!")).toBe(
      "lancamento-do-gw-transport-na-guine-bissau",
    );
    expect(estimateReadTime("palavra ".repeat(400))).toBe("3 min");
  });

  it("valida credenciais e tokens assinados do Painel Editorial", () => {
    const authOk = verifyBlogAdminCredentials("admin@gwdigitalcompany.com", "Admin@2026");
    expect(authOk.ok).toBe(true);
    const authBad = verifyBlogAdminCredentials("admin@gwdigitalcompany.com", "errada");
    expect(authBad.ok).toBe(false);

    const token = signBlogAdminToken({ email: "admin@gwdigitalcompany.com", name: "Admin GWDC" });
    const verified = verifyBlogAdminToken(token);
    expect(verified?.email).toBe("admin@gwdigitalcompany.com");
  });

  it("cria, atualiza, lista no sitemap e remove uma notícia", async () => {
    const uniqueSlug = `teste-noticia-seo-${Date.now()}`;
    const created = await createBlogPost({
      title: "Notícia de Teste SEO GWDC",
      slug: uniqueSlug,
      excerpt: "Resumo completo da notícia de teste para validar o CMS editorial da GW Digital Company.",
      content: "## Introdução\n\nEste é um conteúdo editorial completo de teste para validar publicação e SEO.",
      category: "Notícias",
      tags: ["Teste", "SEO"],
      status: "PUBLISHED",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const fetched = await getBlogPostBySlug(created.post.slug);
    expect(fetched?.title).toBe("Notícia de Teste SEO GWDC");

    const updated = await updateBlogPost(created.post.slug, { title: "Notícia Atualizada SEO GWDC" });
    expect(updated.ok).toBe(true);

    const { posts } = await listBlogPosts({ includeDrafts: false });
    expect(posts.some((p) => p.slug === created.post.slug)).toBe(true);

    const sitemapEntries = await sitemap();
    expect(sitemapEntries.some((entry) => entry.url.endsWith(`/blog/${created.post.slug}`))).toBe(true);

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toContain("sitemap.xml");

    const deleted = await deleteBlogPost(created.post.slug);
    expect(deleted).toBe(true);
  });
});
