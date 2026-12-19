import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { attachBlogAdminCookie, signBlogAdminToken, verifyBlogAdminCredentials } from "@/lib/blog/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body || {};
    if (!email || !password) {
      return apiError(422, "VALIDATION_ERROR", "Informe e-mail e senha administrativos.");
    }

    const auth = verifyBlogAdminCredentials(String(email), String(password));
    if (!auth.ok) {
      return apiError(401, "INVALID_CREDENTIALS", "Credenciais administrativas inválidas.");
    }

    const token = signBlogAdminToken({ email: auth.email, name: auth.name });
    const res = apiSuccess({
      user: { email: auth.email, name: auth.name, role: "ADMIN_EDITORIAL" },
    });
    return attachBlogAdminCookie(res, token);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
