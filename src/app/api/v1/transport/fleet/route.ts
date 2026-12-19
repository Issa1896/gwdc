import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest, isAdminRole } from "@/lib/transport/auth-server";
import { createVehicle, deleteVehicle, listFleet, updateVehicle } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const frota = await listFleet();
  return apiSuccess({ total: frota.length, frota });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Apenas administradores podem cadastrar veículos na frota.");
  }

  try {
    const body = await req.json();
    const { identificador, nome, tipo, operadora, rotaId, driverId, capacidadeTotal, combustivelPct } = body || {};
    if (!identificador || !nome || !tipo) {
      return apiError(422, "VALIDATION_ERROR", "Identificador, nome e tipo do veículo são obrigatórios.");
    }

    const veiculo = await createVehicle({
      identificador,
      nome,
      tipo,
      operadora: operadora || "Expresso Nacional da Guiné",
      rotaId: rotaId || "rot-01",
      driverId,
      capacidadeTotal: Number(capacidadeTotal) || 48,
      combustivelPct: combustivelPct !== undefined ? Number(combustivelPct) : 95,
    });
    return apiSuccess({ veiculo }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...patch } = body || {};
    if (!id) return apiError(422, "VALIDATION_ERROR", "Informe o ID do veículo.");

    const updated = await updateVehicle(id, patch);
    if (!updated) return apiError(404, "NOT_FOUND", "Veículo não encontrado.");
    return apiSuccess({ veiculo: updated });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function DELETE(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Sem permissão para remover veículos.");
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return apiError(422, "VALIDATION_ERROR", "Informe ?id= do veículo.");

  const deleted = await deleteVehicle(id);
  if (!deleted) return apiError(404, "NOT_FOUND", "Veículo não encontrado.");
  return apiSuccess({ deleted: true, id });
}
