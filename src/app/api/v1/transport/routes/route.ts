import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest, isAdminRole } from "@/lib/transport/auth-server";
import { createRoute, deleteRoute, listRoutes, updateRoute } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const rotas = await listRoutes();
  return apiSuccess({ total: rotas.length, rotas });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Apenas administradores e operadores podem criar rotas.");
  }

  try {
    const body = await req.json();
    const { origem, destino, modalidade, operadora, distanciaKm, duracaoEstimada, precoFCFA, precoExecutivoFCFA, horarios, paradas, diasOperacao, code } = body || {};

    if (!origem || !destino || !operadora || !precoFCFA) {
      return apiError(422, "VALIDATION_ERROR", "Origem, destino, operadora e tarifa em FCFA são obrigatórios.");
    }

    const rota = await createRoute({
      code,
      origem,
      destino,
      modalidade: modalidade === "maritimo" ? "maritimo" : modalidade === "urbano" ? "urbano" : "rodoviario",
      operadora,
      distanciaKm: Number(distanciaKm) || 100,
      duracaoEstimada: duracaoEstimada || "2h 00min",
      precoFCFA: Number(precoFCFA),
      precoExecutivoFCFA: precoExecutivoFCFA ? Number(precoExecutivoFCFA) : undefined,
      horarios: Array.isArray(horarios)
        ? horarios
        : typeof horarios === "string"
          ? horarios.split(",").map((s: string) => s.trim()).filter(Boolean)
          : ["08:00", "14:00"],
      paradas: Array.isArray(paradas)
        ? paradas
        : typeof paradas === "string"
          ? paradas.split(",").map((s: string) => s.trim()).filter(Boolean)
          : undefined,
      diasOperacao,
    });

    return apiSuccess({ rota }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function PATCH(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Sem permissão para atualizar rotas.");
  }

  try {
    const body = await req.json();
    const { id, ...patch } = body || {};
    if (!id) return apiError(422, "VALIDATION_ERROR", "Informe o ID da rota.");

    const updated = await updateRoute(id, patch);
    if (!updated) return apiError(404, "NOT_FOUND", "Rota não encontrada.");
    return apiSuccess({ rota: updated });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function DELETE(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Sem permissão para remover rotas.");
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return apiError(422, "VALIDATION_ERROR", "Informe o parâmetro ?id= da rota.");

  const deleted = await deleteRoute(id);
  if (!deleted) return apiError(404, "NOT_FOUND", "Rota não encontrada.");
  return apiSuccess({ deleted: true, id });
}
