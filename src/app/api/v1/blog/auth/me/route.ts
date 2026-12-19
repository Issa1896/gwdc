import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getBlogAdminFromRequest } from "@/lib/blog/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = getBlogAdminFromRequest(req);
  if (!admin) {
    return apiError(401, "UNAUTHENTICATED", "Sessão administrativa não autenticada.");
  }
  return apiSuccess({ authenticated: true, user: admin });
}
