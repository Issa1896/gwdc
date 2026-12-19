import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getSessionFromRequest } from "@/lib/transport/auth-server";
import { findTransportUserById } from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return apiError(401, "UNAUTHENTICATED", "Sessão não autenticada.");
  }

  const user = await findTransportUserById(session.sub);
  if (!user) {
    // Sessão válida assinada (ex: após cold restart) — devolve payload da sessão
    return apiSuccess({
      authenticated: true,
      user: {
        id: session.sub,
        name: session.name,
        email: session.email,
        phone: session.phone,
        role: session.role,
        status: "ativo",
        createdAt: new Date().toISOString(),
      },
    });
  }

  return apiSuccess({
    authenticated: true,
    user,
  });
}
