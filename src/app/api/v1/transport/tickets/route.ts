import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest } from "@/lib/transport/auth-server";
import { createTicket, listTickets, validateOrUpdateTicket } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const modalidade = searchParams.get("modalidade") || undefined;
  const rotaId = searchParams.get("rotaId") || undefined;

  const bilhetes = await listTickets({ status, modalidade, rotaId });
  return apiSuccess({ total: bilhetes.length, bilhetes });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  try {
    const body = await req.json();
    const {
      passageiroNome,
      passageiroBI,
      passageiroTelefone,
      passageiroEmail,
      rotaId,
      classe,
      dataViagem,
      horarioPartida,
      assento,
      bagagemKg,
      metodoPagamento,
    } = body || {};

    if (!passageiroNome || !rotaId || !dataViagem || !horarioPartida) {
      return apiError(422, "VALIDATION_ERROR", "Nome do passageiro, rota, data e horário são obrigatórios.");
    }

    const result = await createTicket({
      userId: session?.sub,
      passageiroNome,
      passageiroBI: passageiroBI || "GW-NACIONAL",
      passageiroTelefone: passageiroTelefone || session?.phone || "+245 955 000 000",
      passageiroEmail: passageiroEmail || session?.email,
      rotaId,
      classe,
      dataViagem,
      horarioPartida,
      assento,
      bagagemKg: bagagemKg !== undefined ? Number(bagagemKg) : undefined,
      metodoPagamento,
    });

    if (!result.ok) {
      return apiError(409, "TICKET_ERROR", result.error);
    }

    return apiSuccess({ bilhete: result.ticket }, 201);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}

export async function PATCH(req: NextRequest) {
  const session = getSessionFromRequest(req);
  try {
    const body = await req.json();
    const { idOrCode, action } = body || {};
    if (!idOrCode || !action) {
      return apiError(422, "VALIDATION_ERROR", "Informe idOrCode e action (validar, abrir_embarque, cancelar, reembolsar).");
    }

    const result = await validateOrUpdateTicket({
      idOrCode,
      action,
      actorName: session?.name,
    });

    if (!result.ok) {
      return apiError(400, "VALIDATION_FAILED", result.error);
    }

    return apiSuccess({ bilhete: result.ticket });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
