import crypto from "crypto";
import fs from "fs";
import path from "path";
import { BLOG_POSTS } from "@/data/content";
import { prisma } from "@/lib/prisma";

export type BlogStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Conteúdo em Markdown simples (suporta ## subtítulos, listas -, citações >, **negrito**). */
  content: string;
  category: string;
  tags: string[];
  coverImage?: string | null;
  authorName: string;
  authorRole: string;
  readTime: string;
  status: BlogStatus;
  featured: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  views: number;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export const BLOG_CATEGORIES = [
  "Notícias",
  "Estratégia",
  "GovTech",
  "FinTech",
  "Mobilidade",
  "Educação",
  "Saúde",
  "IA & Clima",
  "Comunicados",
] as const;

const FALLBACK_FILE = path.join(process.cwd(), ".gwdc-blog-posts.json");

export function slugifyTitle(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function estimateReadTime(content: string): string {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 190));
  return `${mins} min`;
}

function convertSeedToArticles(): BlogArticle[] {
  return BLOG_POSTS.map((p, index) => {
    const markdown = p.content
      .map((sec) => `## ${sec.heading}\n\n${sec.paragraphs.join("\n\n")}`)
      .join("\n\n");
    const isoDate = new Date(`${p.date}T10:00:00.000Z`).toISOString();
    return {
      id: `seed-blog-${index + 1}`,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      content: markdown,
      category: p.category,
      tags: [p.category, "Guiné-Bissau", "GWDC"],
      coverImage: "/images/gwdc-og.png",
      authorName: p.author,
      authorRole: p.authorRole,
      readTime: p.readTime,
      status: "PUBLISHED" as BlogStatus,
      featured: index === 0,
      seoTitle: p.title,
      seoDescription: p.excerpt,
      views: 180 - index * 25,
      publishedAt: isoDate,
      createdAt: isoDate,
      updatedAt: isoDate,
    };
  });
}

// Store em arquivo JSON (fallback persistente caso o banco MariaDB não tenha a tabela sincronizada ainda)
function readFallbackStore(): BlogArticle[] {
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      const raw = fs.readFileSync(FALLBACK_FILE, "utf-8");
      const parsed = JSON.parse(raw) as BlogArticle[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  const seeded = convertSeedToArticles();
  writeFallbackStore(seeded);
  return seeded;
}

function writeFallbackStore(posts: BlogArticle[]) {
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(posts, null, 2), "utf-8");
  } catch {
    /* ambiente read-only */
  }
}

function mapPrismaPost(row: {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: unknown;
  coverImage: string | null;
  authorName: string;
  authorRole: string;
  readTime: string;
  status: string;
  featured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  views: number;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}): BlogArticle {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    coverImage: row.coverImage,
    authorName: row.authorName,
    authorRole: row.authorRole,
    readTime: row.readTime,
    status: (row.status as BlogStatus) || "PUBLISHED",
    featured: row.featured,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    views: row.views,
    publishedAt: row.publishedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function ensurePrismaSeeded(): Promise<boolean> {
  if (!process.env.DATABASE_URL?.startsWith("mysql://")) {
    return false;
  }
  try {
    const count = await prisma.blogPost.count();
    if (count === 0) {
      const seeds = convertSeedToArticles();
      for (const s of seeds) {
        await prisma.blogPost.create({
          data: {
            slug: s.slug,
            title: s.title,
            excerpt: s.excerpt,
            content: s.content,
            category: s.category,
            tags: s.tags,
            coverImage: s.coverImage ?? null,
            authorName: s.authorName,
            authorRole: s.authorRole,
            readTime: s.readTime,
            status: s.status,
            featured: s.featured,
            seoTitle: s.seoTitle ?? null,
            seoDescription: s.seoDescription ?? null,
            views: s.views,
            publishedAt: new Date(s.publishedAt),
          },
        });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function listBlogPosts(options?: {
  includeDrafts?: boolean;
  category?: string;
  search?: string;
}): Promise<{ posts: BlogArticle[]; storage: "database" | "file_fallback" }> {
  const dbReady = await ensurePrismaSeeded();

  if (dbReady) {
    try {
      const rows = await prisma.blogPost.findMany({
        where: {
          ...(options?.includeDrafts ? {} : { status: "PUBLISHED" }),
          ...(options?.category && options.category !== "Todas" ? { category: options.category } : {}),
        },
        orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      });
      let posts = rows.map(mapPrismaPost);
      if (options?.search) {
        const q = options.search.toLowerCase();
        posts = posts.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.excerpt.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q),
        );
      }
      return { posts, storage: "database" };
    } catch {
      /* fallback */
    }
  }

  let posts = readFallbackStore();
  if (!options?.includeDrafts) {
    posts = posts.filter((p) => p.status === "PUBLISHED");
  }
  if (options?.category && options.category !== "Todas") {
    posts = posts.filter((p) => p.category === options.category);
  }
  if (options?.search) {
    const q = options.search.toLowerCase();
    posts = posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }
  posts.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });
  return { posts, storage: "file_fallback" };
}

export async function getBlogPostBySlug(
  slug: string,
  options?: { includeDrafts?: boolean; incrementViews?: boolean },
): Promise<BlogArticle | null> {
  const dbReady = await ensurePrismaSeeded();

  if (dbReady) {
    try {
      const row = await prisma.blogPost.findUnique({ where: { slug } });
      if (!row) return null;
      if (!options?.includeDrafts && row.status !== "PUBLISHED") return null;
      if (options?.incrementViews) {
        const updated = await prisma.blogPost.update({
          where: { slug },
          data: { views: { increment: 1 } },
        });
        return mapPrismaPost(updated);
      }
      return mapPrismaPost(row);
    } catch {
      /* fallback */
    }
  }

  const posts = readFallbackStore();
  const idx = posts.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  if (!options?.includeDrafts && posts[idx].status !== "PUBLISHED") return null;
  if (options?.incrementViews) {
    posts[idx] = { ...posts[idx], views: posts[idx].views + 1 };
    writeFallbackStore(posts);
  }
  return posts[idx];
}

export async function createBlogPost(input: {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  category?: string;
  tags?: string[];
  coverImage?: string | null;
  authorName?: string;
  authorRole?: string;
  status?: BlogStatus;
  featured?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}): Promise<{ ok: true; post: BlogArticle } | { ok: false; error: string }> {
  const baseSlug = slugifyTitle(input.slug?.trim() || input.title);
  if (!baseSlug) return { ok: false, error: "Título inválido para gerar URL amigável (slug)." };

  const readTime = estimateReadTime(input.content);
  const tags = Array.isArray(input.tags) ? input.tags.filter(Boolean) : [];
  const status: BlogStatus = input.status || "PUBLISHED";
  const featured = Boolean(input.featured);
  const now = new Date();

  const dbReady = await ensurePrismaSeeded();
  if (dbReady) {
    try {
      const existing = await prisma.blogPost.findUnique({ where: { slug: baseSlug } });
      const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      if (featured) {
        await prisma.blogPost.updateMany({ where: { featured: true }, data: { featured: false } });
      }

      const created = await prisma.blogPost.create({
        data: {
          slug: finalSlug,
          title: input.title.trim(),
          excerpt: input.excerpt.trim(),
          content: input.content.trim(),
          category: input.category?.trim() || "Notícias",
          tags,
          coverImage: input.coverImage || null,
          authorName: input.authorName?.trim() || "Redação GW Digital Company",
          authorRole: input.authorRole?.trim() || "Comunicação Institucional",
          readTime,
          status,
          featured,
          seoTitle: input.seoTitle?.trim() || input.title.trim(),
          seoDescription: input.seoDescription?.trim() || input.excerpt.trim(),
          publishedAt: now,
        },
      });
      return { ok: true, post: mapPrismaPost(created) };
    } catch {
      /* fallback */
    }
  }

  const posts = readFallbackStore();
  const exists = posts.some((p) => p.slug === baseSlug);
  const finalSlug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  if (featured) {
    for (const p of posts) p.featured = false;
  }

  const created: BlogArticle = {
    id: `post-${crypto.randomBytes(5).toString("hex")}`,
    slug: finalSlug,
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
    category: input.category?.trim() || "Notícias",
    tags,
    coverImage: input.coverImage || null,
    authorName: input.authorName?.trim() || "Redação GW Digital Company",
    authorRole: input.authorRole?.trim() || "Comunicação Institucional",
    readTime,
    status,
    featured,
    seoTitle: input.seoTitle?.trim() || input.title.trim(),
    seoDescription: input.seoDescription?.trim() || input.excerpt.trim(),
    views: 0,
    publishedAt: now.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  posts.unshift(created);
  writeFallbackStore(posts);
  return { ok: true, post: created };
}

export async function updateBlogPost(
  slug: string,
  patch: Partial<{
    title: string;
    newSlug: string;
    excerpt: string;
    content: string;
    category: string;
    tags: string[];
    coverImage: string | null;
    authorName: string;
    authorRole: string;
    status: BlogStatus;
    featured: boolean;
    seoTitle: string | null;
    seoDescription: string | null;
  }>,
): Promise<{ ok: true; post: BlogArticle } | { ok: false; error: string }> {
  const dbReady = await ensurePrismaSeeded();

  if (dbReady) {
    try {
      const current = await prisma.blogPost.findUnique({ where: { slug } });
      if (!current) return { ok: false, error: "Notícia não encontrada." };

      if (patch.featured) {
        await prisma.blogPost.updateMany({ where: { featured: true }, data: { featured: false } });
      }

      const nextSlug = patch.newSlug ? slugifyTitle(patch.newSlug) : undefined;
      const updated = await prisma.blogPost.update({
        where: { slug },
        data: {
          ...(nextSlug && nextSlug !== slug ? { slug: nextSlug } : {}),
          ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
          ...(patch.excerpt !== undefined ? { excerpt: patch.excerpt.trim() } : {}),
          ...(patch.content !== undefined
            ? { content: patch.content.trim(), readTime: estimateReadTime(patch.content) }
            : {}),
          ...(patch.category !== undefined ? { category: patch.category.trim() } : {}),
          ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
          ...(patch.coverImage !== undefined ? { coverImage: patch.coverImage } : {}),
          ...(patch.authorName !== undefined ? { authorName: patch.authorName.trim() } : {}),
          ...(patch.authorRole !== undefined ? { authorRole: patch.authorRole.trim() } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.featured !== undefined ? { featured: patch.featured } : {}),
          ...(patch.seoTitle !== undefined ? { seoTitle: patch.seoTitle } : {}),
          ...(patch.seoDescription !== undefined ? { seoDescription: patch.seoDescription } : {}),
        },
      });
      return { ok: true, post: mapPrismaPost(updated) };
    } catch {
      /* fallback */
    }
  }

  const posts = readFallbackStore();
  const idx = posts.findIndex((p) => p.slug === slug);
  if (idx === -1) return { ok: false, error: "Notícia não encontrada." };

  if (patch.featured) {
    for (const p of posts) p.featured = false;
  }

  const cur = posts[idx];
  const next: BlogArticle = {
    ...cur,
    slug: patch.newSlug ? slugifyTitle(patch.newSlug) || cur.slug : cur.slug,
    title: patch.title !== undefined ? patch.title.trim() : cur.title,
    excerpt: patch.excerpt !== undefined ? patch.excerpt.trim() : cur.excerpt,
    content: patch.content !== undefined ? patch.content.trim() : cur.content,
    readTime: patch.content !== undefined ? estimateReadTime(patch.content) : cur.readTime,
    category: patch.category !== undefined ? patch.category.trim() : cur.category,
    tags: patch.tags !== undefined ? patch.tags : cur.tags,
    coverImage: patch.coverImage !== undefined ? patch.coverImage : cur.coverImage,
    authorName: patch.authorName !== undefined ? patch.authorName.trim() : cur.authorName,
    authorRole: patch.authorRole !== undefined ? patch.authorRole.trim() : cur.authorRole,
    status: patch.status !== undefined ? patch.status : cur.status,
    featured: patch.featured !== undefined ? patch.featured : cur.featured,
    seoTitle: patch.seoTitle !== undefined ? patch.seoTitle : cur.seoTitle,
    seoDescription: patch.seoDescription !== undefined ? patch.seoDescription : cur.seoDescription,
    updatedAt: new Date().toISOString(),
  };

  posts[idx] = next;
  writeFallbackStore(posts);
  return { ok: true, post: next };
}

export async function deleteBlogPost(slug: string): Promise<boolean> {
  const dbReady = await ensurePrismaSeeded();

  if (dbReady) {
    try {
      await prisma.blogPost.delete({ where: { slug } });
      return true;
    } catch {
      /* fallback */
    }
  }

  const posts = readFallbackStore();
  const before = posts.length;
  const filtered = posts.filter((p) => p.slug !== slug);
  if (filtered.length < before) {
    writeFallbackStore(filtered);
    return true;
  }
  return false;
}
