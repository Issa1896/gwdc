import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest, isAdminRole } from "@/lib/transport/auth-server";
import { createDriver, deleteDriver, listDrivers, updateDriver } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const motoristas = await listDrivers();
  return apiSuccess({ total: motoristas.length, motoristas });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Apenas administradores podem cadastrar motoristas ou capitães.");
  }
  try {
    const body = await req.json();
    const { fullName, licenseNumber, licenseCategory, phone, email, veiculoAtual } = body || {};
    if (!fullName || !licenseNumber || !phone) {
      return apiError(422, "VALIDATION_ERROR", "Nome completo, número da licença/carta e telefone são obrigatórios.");
    }
    const motorista = await createDriver({
      fullName,
      licenseNumber,
      licenseCategory: licenseCategory || "Categoria D — Ônibus Interurbano",
      phone,
      email,
      veiculoAtual,
    });
    return apiSuccess({ motorista }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...patch } = body || {};
    if (!id) return apiError(422, "VALIDATION_ERROR", "Informe o ID do motorista.");
    const motorista = await updateDriver(id, patch);
    if (!motorista) return apiError(404, "NOT_FOUND", "Motorista não encontrado.");
    return apiSuccess({ motorista });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return apiError(422, "VALIDATION_ERROR", "Informe ?id= do motorista.");
  const deleted = await deleteDriver(id);
  if (!deleted) return apiError(404, "NOT_FOUND", "Motorista não encontrado.");
  return apiSuccess({ deleted: true, id });
}
