import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { processChatbotMessage } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history } = body || {};
    if (!message || typeof message !== "string" || !message.trim()) {
      return apiError(422, "VALIDATION_ERROR", "Informe o campo 'message'.");
    }

    const result = await processChatbotMessage({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
    });

    return apiSuccess(result);
  } catch {
    return apiError(400, "INVALID_JSON", "Corpo da requisição inválido.");
  }
}
