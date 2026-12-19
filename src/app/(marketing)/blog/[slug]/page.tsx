import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock3, Eye, Share2, Tag } from "lucide-react";
import { getBlogPostBySlug, listBlogPosts } from "@/lib/blog/repository";
import { ArticleBody } from "@/components/blog/article-body";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CTABand } from "@/components/marketing/sections";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://gwdigitalcompany.com").replace(/\/$/, "");

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug, { includeDrafts: false, incrementViews: false });
  if (!post) return { title: "Artigo não encontrado" };

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const url = `${SITE_URL}/blog/${post.slug}`;
  const ogImage =
    post.coverImage && !post.coverImage.startsWith("data:")
      ? post.coverImage
      : `${SITE_URL}/images/gwdc-og.png`;

  return {
    title,
    description,
    keywords: [...post.tags, post.category, "GW Digital Company", "Guiné-Bissau"],
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      url,
      title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      tags: post.tags,
      images: [{ url: ogImage, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

/** Página de notícia / artigo do blog com Dados Estruturados JSON-LD NewsArticle para Google Search & News. */
export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug, { includeDrafts: false, incrementViews: true });
  if (!post) notFound();

  const { posts: allPosts } = await listBlogPosts({ includeDrafts: false });
  const related = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const articleUrl = `${SITE_URL}/blog/${post.slug}`;
  const jsonLdImage =
    post.coverImage && !post.coverImage.startsWith("data:")
      ? post.coverImage.startsWith("http")
        ? post.coverImage
        : `${SITE_URL}${post.coverImage}`
      : `${SITE_URL}/images/gwdc-og.png`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    image: [jsonLdImage],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    inLanguage: "pt-GW",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    author: {
      "@type": "Person",
      name: post.authorName,
      jobTitle: post.authorRole,
    },
    publisher: {
      "@type": "Organization",
      name: "GW Digital Company",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/gwdc-logo.png`,
      },
    },
    keywords: post.tags.join(", "),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Link
          href="/blog"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-ink-muted transition hover:text-brand-600"
        >
          <ArrowLeft className="size-4" /> Voltar para notícias e blog
        </Link>

        <header>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{post.category}</Badge>
            {post.featured && <Badge tone="warning">Destaque Editorial</Badge>}
          </div>

          <h1 className="font-display text-3xl leading-tight font-bold text-ink sm:text-4xl">{post.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">{post.excerpt}</p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-4 text-xs text-ink-faint">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="block font-semibold text-ink">{post.authorName}</span>
                <span>{post.authorRole}</span>
              </div>
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3.5" /> {formatDate(post.publishedAt)}
              </span>
              <span className="flex items-center gap-1">
                <Clock3 className="size-3.5" /> {post.readTime} de leitura
              </span>
              <span className="flex items-center gap-1">
                <Eye className="size-3.5" /> {post.views} leituras
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Share2 className="size-3.5 text-ink-faint" />
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${articleUrl}`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand-500 hover:text-brand-600"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand-500 hover:text-brand-600"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </header>

        {post.coverImage && (
          <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface-alt shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverImage} alt={post.title} className="max-h-[440px] w-full object-cover" />
          </div>
        )}

        <div className="mt-8">
          <ArticleBody content={post.content} />
        </div>

        {post.tags.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
            <Tag className="size-4 text-ink-faint" />
            {post.tags.map((t) => (
              <Link
                key={t}
                href={`/blog?q=${encodeURIComponent(t)}`}
                className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-medium text-ink-muted hover:border-brand-500 hover:text-ink"
              >
                #{t}
              </Link>
            ))}
          </div>
        )}
      </article>

      {/* Outras notícias */}
      {related.length > 0 && (
        <section className="border-t border-border bg-surface-alt/50 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="mb-6 font-display text-xl font-bold text-ink">Continue lendo</h2>
            <div className="grid gap-5 md:grid-cols-3">
              {related.map((item) => (
                <Link key={item.slug} href={`/blog/${item.slug}`} className="group">
                  <Card className="flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-400">
                    <Badge tone="navy" className="mb-2.5 self-start">
                      {item.category}
                    </Badge>
                    <h3 className="font-display text-base font-bold text-ink group-hover:text-brand-600">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 line-clamp-3 text-xs leading-relaxed text-ink-muted">{item.excerpt}</p>
                    <p className="mt-4 text-[11px] text-ink-faint">{formatDate(item.publishedAt)}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CTABand
        title="Quer conhecer nossas plataformas?"
        description="Explore os 18 produtos e demonstrações interativas da GW Digital Company."
        primaryLabel="Ver produtos"
        primaryHref="/produtos"
        secondaryLabel="Acessar GW Transport"
        secondaryHref="/app/gw-transport"
      />
    </>
  );
}
