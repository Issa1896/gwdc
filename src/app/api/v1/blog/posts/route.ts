import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getBlogAdminFromRequest } from "@/lib/blog/auth";
import { createBlogPost, listBlogPosts } from "@/lib/blog/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || undefined;
  const search = searchParams.get("q") || undefined;
  const includeDraftsParam = searchParams.get("all") === "1";

  const admin = getBlogAdminFromRequest(req);
  const includeDrafts = includeDraftsParam && Boolean(admin);

  const result = await listBlogPosts({ includeDrafts, category, search });
  return apiSuccess({
    total: result.posts.length,
    storage: result.storage,
    posts: result.posts,
  });
}

export async function POST(req: NextRequest) {
  const admin = getBlogAdminFromRequest(req);
  if (!admin) {
    return apiError(401, "UNAUTHORIZED", "Faça login no painel administrativo para publicar notícias.");
  }

  try {
    const body = await req.json();
    const {
      title,
      slug,
      excerpt,
      content,
      category,
      tags,
      coverImage,
      authorName,
      authorRole,
      status,
      featured,
      seoTitle,
      seoDescription,
    } = body || {};

    if (!title || typeof title !== "string" || title.trim().length < 5) {
      return apiError(422, "VALIDATION_ERROR", "Informe um título com pelo menos 5 caracteres.");
    }
    if (!excerpt || typeof excerpt !== "string" || excerpt.trim().length < 15) {
      return apiError(422, "VALIDATION_ERROR", "Informe um resumo (chamada) com pelo menos 15 caracteres.");
    }
    if (!content || typeof content !== "string" || content.trim().length < 30) {
      return apiError(422, "VALIDATION_ERROR", "O conteúdo da notícia precisa ter pelo menos 30 caracteres.");
    }

    const parsedTags = Array.isArray(tags)
      ? tags.map(String)
      : typeof tags === "string"
        ? tags
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean)
        : [];

    const result = await createBlogPost({
      title,
      slug,
      excerpt,
      content,
      category,
      tags: parsedTags,
      coverImage,
      authorName: authorName || admin.name,
      authorRole: authorRole || "GW Digital Company",
      status,
      featured,
      seoTitle,
      seoDescription,
    });

    if (!result.ok) {
      return apiError(400, "CREATE_FAILED", result.error);
    }

    return apiSuccess({ post: result.post }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
