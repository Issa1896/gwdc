import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { attachSessionCookie, signTransportToken } from "@/lib/transport/auth-server";
import { registerTransportUser } from "@/lib/transport/repository";
import type { TransportRole } from "@/data/transport/types";

export const dynamic = "force-dynamic";

const ALLOWED_SIGNUP_ROLES: TransportRole[] = ["PASSAGEIRO", "ADMIN_OPERADOR", "MOTORISTA", "FISCAL_EMBARQUE"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, password, documentNumber, companyName, role } = body || {};

    if (!name || typeof name !== "string" || name.trim().length < 3) {
      return apiError(422, "VALIDATION_ERROR", "Informe o nome completo (mínimo 3 caracteres).");
    }
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return apiError(422, "VALIDATION_ERROR", "Informe um endereço de e-mail válido.");
    }
    if (!phone || typeof phone !== "string" || phone.trim().length < 7) {
      return apiError(422, "VALIDATION_ERROR", "Informe um número de telefone válido (ex: +245 955 000 000).");
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return apiError(422, "VALIDATION_ERROR", "A senha deve conter no mínimo 6 caracteres.");
    }

    const safeRole: TransportRole =
      typeof role === "string" && ALLOWED_SIGNUP_ROLES.includes(role as TransportRole)
        ? (role as TransportRole)
        : "PASSAGEIRO";

    const result = await registerTransportUser({
      name,
      email,
      phone,
      password,
      documentNumber,
      companyName,
      role: safeRole,
      createdByAdmin: false,
    });

    if (!result.ok) {
      return apiError(409, "EMAIL_EXISTS", result.error);
    }

    const token = signTransportToken(result.user);
    const res = apiSuccess(
      {
        user: result.user,
        accessToken: token,
      },
      201,
    );
    return attachSessionCookie(res, token);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
