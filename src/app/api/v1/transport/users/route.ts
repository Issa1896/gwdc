import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest, isAdminRole } from "@/lib/transport/auth-server";
import { listTransportUsers, registerTransportUser, updateTransportUser } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Acesso restrito a administradores do GW Transport.");
  }
  const usuarios = await listTransportUsers();
  return apiSuccess({ total: usuarios.length, usuarios });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Apenas administradores podem criar contas internas.");
  }
  try {
    const body = await req.json();
    const { name, email, phone, password, documentNumber, companyName, role } = body || {};
    if (!name || !email || !phone || !password) {
      return apiError(422, "VALIDATION_ERROR", "Nome, e-mail, telefone e senha são obrigatórios.");
    }
    const result = await registerTransportUser({
      name,
      email,
      phone,
      password,
      documentNumber,
      companyName,
      role,
      createdByAdmin: true,
    });
    if (!result.ok) return apiError(409, "EMAIL_EXISTS", result.error);
    return apiSuccess({ usuario: result.user }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function PATCH(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Apenas administradores podem alterar permissões de usuários.");
  }
  try {
    const body = await req.json();
    const { id, ...patch } = body || {};
    if (!id) return apiError(422, "VALIDATION_ERROR", "Informe o ID do usuário.");
    const usuario = await updateTransportUser(id, patch);
    if (!usuario) return apiError(404, "NOT_FOUND", "Usuário não encontrado.");
    return apiSuccess({ usuario });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
