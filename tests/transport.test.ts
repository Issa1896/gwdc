import { describe, expect, it } from "vitest";
import { hashPassword, signTransportToken, verifyPassword, verifyTransportToken } from "@/lib/transport/auth-server";
import {
  authenticateTransportUser,
  createRoute,
  createTicket,
  getDashboardMetrics,
  processChatbotMessage,
  registerTransportUser,
  validateOrUpdateTicket,
} from "@/lib/transport/repository";

describe("GW Transport — Autenticação, Bilhetagem, Rotas e Chatbot", () => {
  it("gera e valida hashes de senha scrypt e tokens HMAC-SHA256", () => {
    const hash = hashPassword("Segredo@2026");
    expect(verifyPassword("Segredo@2026", hash)).toBe(true);
    expect(verifyPassword("SenhaErrada", hash)).toBe(false);

    const token = signTransportToken({
      id: "tusr-test-1",
      email: "teste@transportes.gwdigitalcompany.com",
      name: "Operador Teste",
      role: "ADMIN_OPERADOR",
      phone: "+245 955 111 222",
    });
    const decoded = verifyTransportToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.sub).toBe("tusr-test-1");
    expect(decoded?.role).toBe("ADMIN_OPERADOR");
  });

  it("cadastra novo usuário, bloqueia duplicado e autentica com sucesso", async () => {
    const uniqueEmail = `novo.${Date.now()}@transportes.gwdigitalcompany.com`;
    const reg = await registerTransportUser({
      name: "Malam Djassi",
      email: uniqueEmail,
      phone: "+245 955 889 900",
      password: "MinhaSenha@2026",
      role: "PASSAGEIRO",
    });
    expect(reg.ok).toBe(true);

    const dup = await registerTransportUser({
      name: "Duplicado",
      email: uniqueEmail,
      phone: "+245 955 889 900",
      password: "MinhaSenha@2026",
    });
    expect(dup.ok).toBe(false);

    const authOk = await authenticateTransportUser(uniqueEmail, "MinhaSenha@2026");
    expect(authOk.ok).toBe(true);

    const authFail = await authenticateTransportUser(uniqueEmail, "errada123");
    expect(authFail.ok).toBe(false);
  });

  it("cria rota, emite bilhete, bloqueia assento ocupado e valida embarque QR", async () => {
    const rota = await createRoute({
      origem: "Bissau (Terminal Central)",
      destino: "Quinhamel",
      modalidade: "rodoviario",
      operadora: "GW Express Test",
      distanciaKm: 42,
      duracaoEstimada: "55min",
      precoFCFA: 1800,
      horarios: ["09:00", "15:00"],
    });
    expect(rota.id).toBeTruthy();

    const issued = await createTicket({
      passageiroNome: "Binta Baldé",
      passageiroBI: "GW-TEST-991",
      passageiroTelefone: "+245 955 332 211",
      rotaId: rota.id,
      dataViagem: "2026-12-25",
      horarioPartida: "09:00",
      assento: "4A",
      metodoPagamento: "orange_money",
    });
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;

    const conflict = await createTicket({
      passageiroNome: "Outro Passageiro",
      passageiroBI: "GW-TEST-992",
      passageiroTelefone: "+245 955 332 212",
      rotaId: rota.id,
      dataViagem: "2026-12-25",
      horarioPartida: "09:00",
      assento: "4A",
    });
    expect(conflict.ok).toBe(false);

    const validated = await validateOrUpdateTicket({
      idOrCode: issued.ticket.codigoValidacao,
      action: "validar",
      actorName: "Fiscal Teste",
    });
    expect(validated.ok).toBe(true);
    if (validated.ok) {
      expect(validated.ticket.status).toBe("validado");
    }
  });

  it("retorna métricas consolidadas e respostas do chatbot pronto para API", async () => {
    const metrics = await getDashboardMetrics();
    expect(metrics.rotasAtivas).toBeGreaterThan(0);
    expect(metrics.receitaPorDia.length).toBe(7);

    const chat = await processChatbotMessage({ message: "Consultar bilhete GW-BIL-88645" });
    expect(chat.reply).toContain("GW-BIL-88645");
    expect(chat.mode).toBe("awaiting_api_key");
  });
});
