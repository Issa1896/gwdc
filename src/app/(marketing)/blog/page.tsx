import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Clock3, Eye, PenSquare, Search } from "lucide-react";
import { BLOG_CATEGORIES, listBlogPosts } from "@/lib/blog/repository";
import { PageHero, CTABand } from "@/components/marketing/sections";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog & Notícias",
  description:
    "Notícias oficiais, comunicados e análises da GW Digital Company sobre transformação digital, GovTech, FinTech, mobilidade, educação e inovação na Guiné-Bissau.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Blog & Notícias | GW Digital Company",
    description:
      "Acompanhe as novidades, lançamentos e artigos da GW Digital Company sobre a transformação digital da Guiné-Bissau.",
    url: "https://gwdigitalcompany.com/blog",
    type: "website",
  },
};

interface BlogPageProps {
  searchParams: Promise<{ q?: string; categoria?: string }>;
}

/** Página Blog & Notícias — alimentada dinamicamente pelo Painel Administrativo /admin/blog. */
export default async function BlogPage({ searchParams }: BlogPageProps) {
  const sp = await searchParams;
  const query = sp.q?.trim() || "";
  const activeCategory = sp.categoria?.trim() || "Todas";

  const { posts } = await listBlogPosts({
    includeDrafts: false,
    category: activeCategory !== "Todas" ? activeCategory : undefined,
    search: query || undefined,
  });

  const [featured, ...rest] = posts;

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "Início", href: "/" }, { label: "Blog & Notícias" }]}
        eyebrow="Blog & Sala de Imprensa"
        title="Notícias e ideias que constroem o futuro"
        description="Acompanhe os lançamentos, comunicados oficiais e análises da GW Digital Company sobre a transformação digital da Guiné-Bissau e da África Ocidental."
      />

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Barra de Busca + Filtros de Categoria + Acesso Editorial */}
          <div className="mb-10 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <form action="/blog" method="GET" className="relative flex flex-1 items-center gap-2">
              {activeCategory !== "Todas" && <input type="hidden" name="categoria" value={activeCategory} />}
              <Search className="pointer-events-none absolute left-3 size-4 text-ink-faint" />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Pesquisar notícias, artigos ou projetos GWDC..."
                className="w-full rounded-xl border border-border bg-surface-alt py-2.5 pr-4 pl-9 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-hidden"
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                Buscar
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              {["Todas", ...BLOG_CATEGORIES.slice(0, 6)].map((cat) => {
                const isActive = activeCategory === cat;
                const href =
                  cat === "Todas"
                    ? query
                      ? `/blog?q=${encodeURIComponent(query)}`
                      : "/blog"
                    : `/blog?categoria=${encodeURIComponent(cat)}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
                return (
                  <Link
                    key={cat}
                    href={href}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-navy-900 text-white dark:bg-brand-600"
                        : "border border-border bg-surface-alt text-ink-muted hover:text-ink"
                    }`}
                  >
                    {cat}
                  </Link>
                );
              })}

              <Link
                href="/admin/blog"
                className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-brand-500/30 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-950/60 dark:text-brand-300"
              >
                <PenSquare className="size-3.5" /> Publicar Notícia
              </Link>
            </div>
          </div>

          {posts.length === 0 ? (
            <Card className="p-12 text-center">
              <h2 className="font-display text-lg font-bold text-ink">Nenhuma notícia encontrada</h2>
              <p className="mt-2 text-sm text-ink-muted">
                Tente limpar o filtro de busca ou explorar todas as categorias publicadas.
              </p>
              <Link
                href="/blog"
                className="mt-5 inline-flex rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Ver todas as notícias
              </Link>
            </Card>
          ) : (
            <>
              {/* Destaque */}
              {featured && (
                <Link href={`/blog/${featured.slug}`} className="group mb-12 block">
                  <Card className="overflow-hidden transition-all group-hover:-translate-y-1 group-hover:border-brand-400">
                    <div className="grid lg:grid-cols-2">
                      <div className="flex flex-col justify-center p-8 sm:p-10">
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <Badge tone="brand">{featured.category}</Badge>
                          {featured.featured && <Badge tone="warning">Destaque</Badge>}
                        </div>
                        <h2 className="font-display text-2xl leading-snug font-bold text-ink group-hover:text-brand-600 sm:text-3xl dark:group-hover:text-brand-300">
                          {featured.title}
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">{featured.excerpt}</p>
                        <p className="mt-6 flex flex-wrap items-center gap-4 text-xs text-ink-faint">
                          <span className="font-medium text-ink">{featured.authorName}</span>
                          <span className="flex items-center gap-1">
                            <CalendarDays className="size-3.5" /> {formatDate(featured.publishedAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock3 className="size-3.5" /> {featured.readTime}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="size-3.5" /> {featured.views}
                          </span>
                        </p>
                      </div>

                      <div className="relative min-h-64 overflow-hidden bg-gradient-to-br from-brand-500/20 via-navy-900 to-brand-800">
                        {featured.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={featured.coverImage}
                            alt={featured.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <span className="font-display text-7xl font-bold text-white/20">
                              {featured.category.slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              )}

              {/* Demais notícias */}
              {rest.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post) => (
                    <Link key={post.slug} href={`/blog/${post.slug}`} className="group">
                      <Card className="flex h-full flex-col overflow-hidden transition-all group-hover:-translate-y-1 group-hover:border-brand-400">
                        {post.coverImage && (
                          <div className="aspect-[16/9] w-full overflow-hidden border-b border-border bg-surface-alt">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-6">
                          <Badge tone="navy" className="mb-3 self-start">
                            {post.category}
                          </Badge>
                          <h3 className="font-display text-lg leading-snug font-semibold text-ink group-hover:text-brand-600 dark:group-hover:text-brand-300">
                            {post.title}
                          </h3>
                          <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{post.excerpt}</p>
                          <p className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-ink-faint">
                            <span className="truncate">{post.authorName}</span>
                            <span className="flex shrink-0 items-center gap-1">
                              <CalendarDays className="size-3.5" /> {formatDate(post.publishedAt)}
                            </span>
                          </p>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CTABand
        title="Quer falar com a GW Digital Company?"
        description="Entre em contato para parcerias institucionais, imprensa ou demonstração dos nossos 18 produtos."
        primaryLabel="Falar com a equipe"
        primaryHref="/contato"
        secondaryLabel="Ver os MVPs"
        secondaryHref="/mvps"
      />
    </>
  );
}
