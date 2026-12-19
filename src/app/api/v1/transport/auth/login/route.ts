import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { attachSessionCookie, signTransportToken } from "@/lib/transport/auth-server";
import { authenticateTransportUser } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body || {};

    if (!email || typeof email !== "string" || !password || typeof password !== "string") {
      return apiError(422, "VALIDATION_ERROR", "E-mail e senha são obrigatórios.");
    }

    const result = await authenticateTransportUser(email, password);
    if (!result.ok) {
      return apiError(401, "INVALID_CREDENTIALS", result.error);
    }

    const token = signTransportToken(result.user);
    const res = apiSuccess({
      user: result.user,
      accessToken: token,
    });
    return attachSessionCookie(res, token);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
