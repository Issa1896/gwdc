import { apiSuccess } from "@/lib/api-response";
import {
  getChatbotConfig,
  getDashboardMetrics,
  listDrivers,
  listFleet,
  listIncidents,
  listRoutes,
  listTickets,
} from "@/lib/transport/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const [metrics, rotas, frota, motoristas, bilhetes, ocorrencias, chatbot] = await Promise.all([
    getDashboardMetrics(),
    listRoutes(),
    listFleet(),
    listDrivers(),
    listTickets(),
    listIncidents(),
    getChatbotConfig(),
  ]);

  return apiSuccess({
    metrics,
    rotas,
    frota,
    motoristas,
    bilhetes,
    ocorrencias,
    chatbot,
  });
}
