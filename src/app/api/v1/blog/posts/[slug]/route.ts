import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getBlogAdminFromRequest } from "@/lib/blog/auth";
import { deleteBlogPost, getBlogPostBySlug, updateBlogPost } from "@/lib/blog/repository";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(req: NextRequest, ctx: RouteContext) {
  const { slug } = await ctx.params;
  const admin = getBlogAdminFromRequest(req);
  const post = await getBlogPostBySlug(slug, { includeDrafts: Boolean(admin), incrementViews: !admin });
  if (!post) {
    return apiError(404, "NOT_FOUND", "Notícia não encontrada.");
  }
  return apiSuccess({ post });
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const admin = getBlogAdminFromRequest(req);
  if (!admin) {
    return apiError(401, "UNAUTHORIZED", "Autenticação administrativa necessária.");
  }

  const { slug } = await ctx.params;
  try {
    const body = await req.json();
    const parsedTags = Array.isArray(body?.tags)
      ? body.tags.map(String)
      : typeof body?.tags === "string"
        ? body.tags
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean)
        : undefined;

    const result = await updateBlogPost(slug, {
      ...body,
      ...(parsedTags !== undefined ? { tags: parsedTags } : {}),
    });

    if (!result.ok) {
      return apiError(404, "UPDATE_FAILED", result.error);
    }
    return apiSuccess({ post: result.post });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const admin = getBlogAdminFromRequest(req);
  if (!admin) {
    return apiError(401, "UNAUTHORIZED", "Autenticação administrativa necessária.");
  }
  const { slug } = await ctx.params;
  const deleted = await deleteBlogPost(slug);
  if (!deleted) {
    return apiError(404, "NOT_FOUND", "Notícia não encontrada.");
  }
  return apiSuccess({ deleted: true, slug });
}
