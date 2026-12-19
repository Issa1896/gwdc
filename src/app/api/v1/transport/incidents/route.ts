import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest } from "@/lib/transport/auth-server";
import { createIncident, listIncidents, updateIncidentStatus } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const ocorrencias = await listIncidents();
  return apiSuccess({ total: ocorrencias.length, ocorrencias });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  try {
    const body = await req.json();
    const { title, description, category, severity, routeName, vehicleCode, reportedBy } = body || {};
    if (!title || !description) {
      return apiError(422, "VALIDATION_ERROR", "Título e descrição da ocorrência são obrigatórios.");
    }
    const ocorrencia = await createIncident({
      title,
      description,
      category: category || "atraso",
      severity: severity || "media",
      routeName,
      vehicleCode,
      reportedBy: reportedBy || session?.name || "Operador GW Transport",
    });
    return apiSuccess({ ocorrencia }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, status } = body || {};
    if (!id || !status) return apiError(422, "VALIDATION_ERROR", "Informe id e status da ocorrência.");
    const updated = await updateIncidentStatus(id, status);
    if (!updated) return apiError(404, "NOT_FOUND", "Ocorrência não encontrada.");
    return apiSuccess({ ocorrencia: updated });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
