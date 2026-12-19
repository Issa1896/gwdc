import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest, isAdminRole } from "@/lib/transport/auth-server";
import { getChatbotConfig, updateChatbotConfig } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getChatbotConfig();
  return apiSuccess({ config });
}

export async function PUT(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session && !isAdminRole(session.role)) {
    return apiError(403, "FORBIDDEN", "Apenas administradores podem configurar a API de Chatbot.");
  }

  try {
    const body = await req.json();
    const config = await updateChatbotConfig({
      ...body,
      updatedBy: session?.name || "Administrador GW Transport",
    });
    return apiSuccess({ config });
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
