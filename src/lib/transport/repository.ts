import crypto from "crypto";
import {
  SEED_BILHETES,
  SEED_CHATBOT_CONFIG,
  SEED_FROTA,
  SEED_MOTORISTAS,
  SEED_OCORRENCIAS,
  SEED_ROTAS,
  SEED_USUARIOS,
} from "@/data/transport/seed";
import type {
  BilheteDigital,
  BilheteStatus,
  ChatbotConfigPublic,
  ChatbotProvider,
  ClasseBilhete,
  DriverStatus,
  IncidentSeverity,
  IncidentStatus,
  MetodoPagamento,
  ModalidadeTransporte,
  Motorista,
  OcorrenciaTransporte,
  Rota,
  RotaStatus,
  TransportDashboardMetrics,
  TransportRole,
  TransportUserPublic,
  VeiculoFrota,
  VeiculoStatus,
} from "@/data/transport/types";
import { hashPassword, maskApiKey, verifyPassword } from "./auth-server";

interface InternalTransportUser extends TransportUserPublic {
  passwordHash: string;
}

interface InternalChatbotConfig extends Omit<ChatbotConfigPublic, "hasApiKey" | "apiKeyMasked"> {
  apiKey: string;
}

interface TransportMemoryStore {
  users: InternalTransportUser[];
  rotas: Rota[];
  frota: VeiculoFrota[];
  motoristas: Motorista[];
  bilhetes: BilheteDigital[];
  ocorrencias: OcorrenciaTransporte[];
  chatbot: InternalChatbotConfig;
}

const DEFAULT_PASSWORDS: Record<string, string> = {
  "admin@transportes.gwdigitalcompany.com": "Admin@2026",
  "operador@transportes.gwdigitalcompany.com": "Operador@2026",
  "fiscal@transportes.gwdigitalcompany.com": "Fiscal@2026",
  "passageiro@transportes.gwdigitalcompany.com": "Passageiro@2026",
};

function createInitialStore(): TransportMemoryStore {
  const users: InternalTransportUser[] = SEED_USUARIOS.map((u) => ({
    ...u,
    passwordHash: hashPassword(DEFAULT_PASSWORDS[u.email] ?? "Transport@2026"),
  }));

  // Compatibilidade com credencial demo global da GWDC
  users.push({
    id: "tusr-demo-gwdc",
    name: "Administrador GWDC Demo",
    email: "demo@gwdc.gw",
    phone: "+245 955 000 001",
    documentNumber: "GW-DEMO-0001",
    companyName: "GW Digital Company",
    role: "SUPER_ADMIN",
    status: "ativo",
    lastLoginAt: new Date().toISOString(),
    createdAt: "2026-01-01T00:00:00.000Z",
    passwordHash: hashPassword("demo1234"),
  });

  const envApiKey = process.env.TRANSPORT_CHATBOT_API_KEY || "";

  return {
    users,
    rotas: JSON.parse(JSON.stringify(SEED_ROTAS)) as Rota[],
    frota: JSON.parse(JSON.stringify(SEED_FROTA)) as VeiculoFrota[],
    motoristas: JSON.parse(JSON.stringify(SEED_MOTORISTAS)) as Motorista[],
    bilhetes: JSON.parse(JSON.stringify(SEED_BILHETES)) as BilheteDigital[],
    ocorrencias: JSON.parse(JSON.stringify(SEED_OCORRENCIAS)) as OcorrenciaTransporte[],
    chatbot: {
      id: SEED_CHATBOT_CONFIG.id,
      enabled: SEED_CHATBOT_CONFIG.enabled,
      provider: (process.env.TRANSPORT_CHATBOT_PROVIDER as ChatbotProvider) || SEED_CHATBOT_CONFIG.provider,
      endpointUrl: process.env.TRANSPORT_CHATBOT_ENDPOINT || SEED_CHATBOT_CONFIG.endpointUrl,
      model: process.env.TRANSPORT_CHATBOT_MODEL || SEED_CHATBOT_CONFIG.model,
      apiKey: envApiKey,
      whatsappEnabled: SEED_CHATBOT_CONFIG.whatsappEnabled,
      whatsappNumber: SEED_CHATBOT_CONFIG.whatsappNumber,
      webWidgetEnabled: SEED_CHATBOT_CONFIG.webWidgetEnabled,
      welcomeMessage: SEED_CHATBOT_CONFIG.welcomeMessage,
      systemPrompt: SEED_CHATBOT_CONFIG.systemPrompt,
      temperature: SEED_CHATBOT_CONFIG.temperature,
      updatedBy: SEED_CHATBOT_CONFIG.updatedBy,
      updatedAt: SEED_CHATBOT_CONFIG.updatedAt,
    },
  };
}

const globalForTransport = globalThis as unknown as {
  __gwTransportStore?: TransportMemoryStore;
};

function getStore(): TransportMemoryStore {
  if (!globalForTransport.__gwTransportStore) {
    globalForTransport.__gwTransportStore = createInitialStore();
  }
  return globalForTransport.__gwTransportStore;
}

function toPublicUser(u: InternalTransportUser): TransportUserPublic {
  const { passwordHash: _ignored, ...pub } = u;
  void _ignored;
  return pub;
}

function toPublicChatbot(c: InternalChatbotConfig): ChatbotConfigPublic {
  const activeKey = c.apiKey || process.env.TRANSPORT_CHATBOT_API_KEY || "";
  return {
    id: c.id,
    enabled: c.enabled,
    provider: c.provider,
    endpointUrl: c.endpointUrl,
    model: c.model,
    hasApiKey: activeKey.trim().length > 0,
    apiKeyMasked: maskApiKey(activeKey),
    whatsappEnabled: c.whatsappEnabled,
    whatsappNumber: c.whatsappNumber,
    webWidgetEnabled: c.webWidgetEnabled,
    welcomeMessage: c.welcomeMessage,
    systemPrompt: c.systemPrompt,
    temperature: c.temperature,
    updatedBy: c.updatedBy,
    updatedAt: c.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// AUTENTICAÇÃO & USUÁRIOS
// ---------------------------------------------------------------------------

export async function authenticateTransportUser(
  email: string,
  password: string,
): Promise<{ ok: true; user: TransportUserPublic } | { ok: false; error: string }> {
  const store = getStore();
  const normalizedEmail = email.trim().toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    return { ok: false, error: "E-mail ou senha incorretos." };
  }
  if (user.status === "suspenso") {
    return { ok: false, error: "Esta conta está suspensa. Contacte o administrador do GW Transport." };
  }
  if (!verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "E-mail ou senha incorretos." };
  }

  user.lastLoginAt = new Date().toISOString();
  return { ok: true, user: toPublicUser(user) };
}

export async function registerTransportUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  documentNumber?: string;
  companyName?: string;
  role?: TransportRole;
  createdByAdmin?: boolean;
}): Promise<{ ok: true; user: TransportUserPublic } | { ok: false; error: string }> {
  const store = getStore();
  const normalizedEmail = input.email.trim().toLowerCase();

  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: "Já existe uma conta cadastrada com este e-mail." };
  }

  // Auto-cadastro público não pode elevar para SUPER_ADMIN diretamente
  let assignedRole: TransportRole = input.role ?? "PASSAGEIRO";
  if (!input.createdByAdmin && assignedRole === "SUPER_ADMIN") {
    assignedRole = "ADMIN_OPERADOR";
  }

  const newUser: InternalTransportUser = {
    id: `tusr-${crypto.randomBytes(6).toString("hex")}`,
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone.trim(),
    documentNumber: input.documentNumber?.trim() || undefined,
    companyName: input.companyName?.trim() || undefined,
    role: assignedRole,
    status: "ativo",
    lastLoginAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(input.password),
  };

  store.users.unshift(newUser);
  return { ok: true, user: toPublicUser(newUser) };
}

export async function findTransportUserById(id: string): Promise<TransportUserPublic | null> {
  const store = getStore();
  const found = store.users.find((u) => u.id === id);
  return found ? toPublicUser(found) : null;
}

export async function listTransportUsers(): Promise<TransportUserPublic[]> {
  return getStore().users.map(toPublicUser);
}

export async function updateTransportUser(
  id: string,
  patch: Partial<Pick<TransportUserPublic, "name" | "phone" | "role" | "status" | "companyName" | "documentNumber">>,
): Promise<TransportUserPublic | null> {
  const store = getStore();
  const user = store.users.find((u) => u.id === id);
  if (!user) return null;
  if (patch.name !== undefined) user.name = patch.name.trim();
  if (patch.phone !== undefined) user.phone = patch.phone.trim();
  if (patch.role !== undefined) user.role = patch.role;
  if (patch.status !== undefined) user.status = patch.status;
  if (patch.companyName !== undefined) user.companyName = patch.companyName;
  if (patch.documentNumber !== undefined) user.documentNumber = patch.documentNumber;
  return toPublicUser(user);
}

// ---------------------------------------------------------------------------
// ROTAS
// ---------------------------------------------------------------------------

export async function listRoutes(): Promise<Rota[]> {
  return getStore().rotas;
}

export async function createRoute(input: {
  code?: string;
  origem: string;
  destino: string;
  modalidade: ModalidadeTransporte;
  operadora: string;
  distanciaKm: number;
  duracaoEstimada: string;
  precoFCFA: number;
  precoExecutivoFCFA?: number;
  horarios: string[];
  paradas?: string[];
  diasOperacao?: string;
}): Promise<Rota> {
  const store = getStore();
  const id = `rot-${crypto.randomBytes(4).toString("hex")}`;
  const code =
    input.code?.trim().toUpperCase() ||
    `RT-${input.origem.slice(0, 2).toUpperCase()}-${input.destino.slice(0, 2).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;

  const rota: Rota = {
    id,
    code,
    origem: input.origem.trim(),
    destino: input.destino.trim(),
    modalidade: input.modalidade,
    operadora: input.operadora.trim(),
    distanciaKm: Number(input.distanciaKm) || 80,
    duracaoEstimada: input.duracaoEstimada.trim() || "2h 00min",
    precoFCFA: Number(input.precoFCFA) || 3500,
    precoExecutivoFCFA: Number(input.precoExecutivoFCFA) || Math.round((Number(input.precoFCFA) || 3500) * 1.5),
    horarios: input.horarios.length > 0 ? input.horarios : ["08:00", "14:00"],
    paradas: input.paradas && input.paradas.length > 0 ? input.paradas : [input.origem.trim(), input.destino.trim()],
    diasOperacao: input.diasOperacao?.trim() || "Diário",
    status: "ativa",
  };

  store.rotas.unshift(rota);
  return rota;
}

export async function updateRoute(
  id: string,
  patch: Partial<Omit<Rota, "id">> & { status?: RotaStatus },
): Promise<Rota | null> {
  const store = getStore();
  const idx = store.rotas.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  store.rotas[idx] = { ...store.rotas[idx], ...patch };
  return store.rotas[idx];
}

export async function deleteRoute(id: string): Promise<boolean> {
  const store = getStore();
  const before = store.rotas.length;
  store.rotas = store.rotas.filter((r) => r.id !== id);
  return store.rotas.length < before;
}

// ---------------------------------------------------------------------------
// FROTA
// ---------------------------------------------------------------------------

export async function listFleet(): Promise<VeiculoFrota[]> {
  return getStore().frota;
}

export async function createVehicle(input: {
  identificador: string;
  nome: string;
  tipo: VeiculoFrota["tipo"];
  operadora: string;
  rotaId: string;
  driverId?: string;
  capacidadeTotal: number;
  combustivelPct?: number;
}): Promise<VeiculoFrota> {
  const store = getStore();
  const rota = store.rotas.find((r) => r.id === input.rotaId);
  const driver = input.driverId ? store.motoristas.find((m) => m.id === input.driverId) : undefined;
  const isMaritimo = input.tipo === "Navio de Passageiros" || input.tipo === "Ferryboat";

  const veiculo: VeiculoFrota = {
    id: `vec-${crypto.randomBytes(4).toString("hex")}`,
    identificador: input.identificador.trim().toUpperCase(),
    nome: input.nome.trim(),
    tipo: input.tipo,
    operadora: input.operadora.trim() || rota?.operadora || "Operadora Nacional GW",
    rotaId: input.rotaId,
    rotaNome: rota ? `${rota.origem.split("(")[0].trim()} → ${rota.destino}` : "Linha Geral",
    driverId: driver?.id,
    driverName: driver?.fullName,
    velocidadeAtual: isMaritimo ? "0 nós" : "0 km/h",
    proximaParada: rota ? rota.origem : "Terminal Central de Bissau",
    eta: "Pronto para partida",
    capacidadeTotal: Number(input.capacidadeTotal) || 48,
    assentosOcupados: 0,
    combustivelPct: Number(input.combustivelPct) || 95,
    latitude: 11.8636,
    longitude: -15.5977,
    ultimaRevisao: new Date().toISOString().split("T")[0],
    status: "parado_estacao",
  };

  store.frota.unshift(veiculo);
  return veiculo;
}

export async function updateVehicle(
  id: string,
  patch: Partial<Omit<VeiculoFrota, "id">> & { status?: VeiculoStatus },
): Promise<VeiculoFrota | null> {
  const store = getStore();
  const idx = store.frota.findIndex((v) => v.id === id);
  if (idx === -1) return null;

  const current = store.frota[idx];
  const isMaritimo = current.tipo === "Navio de Passageiros" || current.tipo === "Ferryboat";
  const next: VeiculoFrota = { ...current, ...patch };

  if (patch.status === "em_transito" && (next.velocidadeAtual === "0 km/h" || next.velocidadeAtual === "0 nós")) {
    next.velocidadeAtual = isMaritimo ? "20 nós" : "70 km/h";
    next.eta = "35 min";
  } else if (patch.status === "parado_estacao" || patch.status === "manutencao") {
    next.velocidadeAtual = isMaritimo ? "0 nós" : "0 km/h";
    if (patch.status === "manutencao") next.eta = "Em Oficina";
  }

  if (patch.rotaId && patch.rotaId !== current.rotaId) {
    const rota = store.rotas.find((r) => r.id === patch.rotaId);
    if (rota) next.rotaNome = `${rota.origem.split("(")[0].trim()} → ${rota.destino}`;
  }

  if (patch.driverId !== undefined) {
    const drv = store.motoristas.find((d) => d.id === patch.driverId);
    next.driverName = drv?.fullName;
  }

  store.frota[idx] = next;
  return next;
}

export async function deleteVehicle(id: string): Promise<boolean> {
  const store = getStore();
  const before = store.frota.length;
  store.frota = store.frota.filter((v) => v.id !== id);
  return store.frota.length < before;
}

// ---------------------------------------------------------------------------
// MOTORISTAS & CAPITÃES
// ---------------------------------------------------------------------------

export async function listDrivers(): Promise<Motorista[]> {
  return getStore().motoristas;
}

export async function createDriver(input: {
  fullName: string;
  licenseNumber: string;
  licenseCategory: string;
  phone: string;
  email?: string;
  veiculoAtual?: string;
}): Promise<Motorista> {
  const store = getStore();
  const driver: Motorista = {
    id: `drv-${crypto.randomBytes(4).toString("hex")}`,
    fullName: input.fullName.trim(),
    licenseNumber: input.licenseNumber.trim().toUpperCase(),
    licenseCategory: input.licenseCategory.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    rating: 5.0,
    completedTrips: 0,
    status: "ativo",
    veiculoAtual: input.veiculoAtual?.trim() || undefined,
  };
  store.motoristas.unshift(driver);
  return driver;
}

export async function updateDriver(
  id: string,
  patch: Partial<Omit<Motorista, "id">> & { status?: DriverStatus },
): Promise<Motorista | null> {
  const store = getStore();
  const idx = store.motoristas.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  store.motoristas[idx] = { ...store.motoristas[idx], ...patch };
  return store.motoristas[idx];
}

export async function deleteDriver(id: string): Promise<boolean> {
  const store = getStore();
  const before = store.motoristas.length;
  store.motoristas = store.motoristas.filter((d) => d.id !== id);
  return store.motoristas.length < before;
}

// ---------------------------------------------------------------------------
// BILHETES & VALIDAÇÃO QR CODE
// ---------------------------------------------------------------------------

export async function listTickets(filters?: {
  userId?: string;
  status?: string;
  modalidade?: string;
  rotaId?: string;
}): Promise<BilheteDigital[]> {
  let list = getStore().bilhetes;
  if (filters?.userId) list = list.filter((b) => b.userId === filters.userId);
  if (filters?.status && filters.status !== "todos") list = list.filter((b) => b.status === filters.status);
  if (filters?.modalidade && filters.modalidade !== "todas") {
    list = list.filter((b) => b.modalidade === filters.modalidade);
  }
  if (filters?.rotaId) list = list.filter((b) => b.rotaId === filters.rotaId);
  return list;
}

export async function createTicket(input: {
  userId?: string;
  passageiroNome: string;
  passageiroBI: string;
  passageiroTelefone: string;
  passageiroEmail?: string;
  rotaId: string;
  classe?: ClasseBilhete;
  dataViagem: string;
  horarioPartida: string;
  assento?: string;
  bagagemKg?: number;
  metodoPagamento?: MetodoPagamento;
}): Promise<{ ok: true; ticket: BilheteDigital } | { ok: false; error: string }> {
  const store = getStore();
  const rota = store.rotas.find((r) => r.id === input.rotaId);
  if (!rota) {
    return { ok: false, error: "Rota selecionada não encontrada." };
  }

  const classe: ClasseBilhete = input.classe === "executiva" ? "executiva" : "economica";
  const assento =
    input.assento?.trim().toUpperCase() ||
    `${Math.floor(1 + Math.random() * 10)}${["A", "B", "C", "D"][Math.floor(Math.random() * 4)]}`;

  // Verifica conflito de assento na mesma rota, data e horário
  const seatTaken = store.bilhetes.some(
    (b) =>
      b.rotaId === rota.id &&
      b.dataViagem === input.dataViagem &&
      b.horarioPartida === input.horarioPartida &&
      b.assento.toUpperCase() === assento &&
      b.status !== "cancelado" &&
      b.status !== "reembolsado",
  );
  if (seatTaken) {
    return { ok: false, error: `O assento ${assento} já está reservado para esta viagem. Escolha outro assento.` };
  }

  const randNum = Math.floor(10000 + Math.random() * 89999);
  const numeroBilhete = `GW-BIL-${randNum}`;
  const suffix = rota.code.split("-").pop() || "GW";
  const codigoValidacao = `QR-${randNum}-${suffix}`;
  const metodo: MetodoPagamento = input.metodoPagamento || "orange_money";
  const prefixPay =
    metodo === "orange_money"
      ? "OM"
      : metodo === "mtn_momo"
        ? "MTN"
        : metodo === "gw_pay"
          ? "GWP"
          : metodo === "cartao"
            ? "CRD"
            : "BALCAO";

  const bagagemKg = Number(input.bagagemKg ?? (classe === "executiva" ? 25 : 15));
  const extraBagagemFCFA = bagagemKg > 20 ? (bagagemKg - 20) * 200 : 0;
  const precoBase = classe === "executiva" ? rota.precoExecutivoFCFA : rota.precoFCFA;

  const ticket: BilheteDigital = {
    id: `bil-${crypto.randomBytes(5).toString("hex")}`,
    numeroBilhete,
    passageiroNome: input.passageiroNome.trim(),
    passageiroBI: input.passageiroBI.trim() || "GW-NACIONAL",
    passageiroTelefone: input.passageiroTelefone.trim(),
    passageiroEmail: input.passageiroEmail?.trim() || undefined,
    userId: input.userId,
    rotaId: rota.id,
    rotaNome: `${rota.origem} → ${rota.destino}`,
    modalidade: rota.modalidade,
    classe,
    dataViagem: input.dataViagem,
    horarioPartida: input.horarioPartida,
    assento,
    bagagemKg,
    precoPagoFCFA: precoBase + extraBagagemFCFA,
    metodoPagamento: metodo,
    referenciaPagamento: `${prefixPay}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randNum.toString().slice(0, 4)}`,
    codigoValidacao,
    status: "confirmado",
    dataEmissao: new Date().toISOString(),
  };

  store.bilhetes.unshift(ticket);
  return { ok: true, ticket };
}

export async function validateOrUpdateTicket(input: {
  idOrCode: string;
  action: "validar" | "abrir_embarque" | "cancelar" | "reembolsar";
  actorName?: string;
}): Promise<{ ok: true; ticket: BilheteDigital } | { ok: false; error: string }> {
  const store = getStore();
  const query = input.idOrCode.trim().toUpperCase();
  const ticket = store.bilhetes.find(
    (b) =>
      b.id.toUpperCase() === query ||
      b.numeroBilhete.toUpperCase() === query ||
      b.codigoValidacao.toUpperCase() === query,
  );

  if (!ticket) {
    return { ok: false, error: `Bilhete ou código QR "${input.idOrCode}" não encontrado no sistema.` };
  }

  if (input.action === "validar") {
    if (ticket.status === "cancelado" || ticket.status === "reembolsado") {
      return { ok: false, error: "Este bilhete foi cancelado e não pode ser embarcado." };
    }
    if (ticket.status === "validado") {
      return { ok: false, error: `Bilhete já foi validado anteriormente por ${ticket.validadoPor || "fiscal"}.` };
    }
    ticket.status = "validado";
    ticket.validadoPor = input.actorName || "Fiscal de Embarque GW";
    ticket.validadoEm = new Date().toISOString();
    return { ok: true, ticket };
  }

  const nextStatus: BilheteStatus =
    input.action === "abrir_embarque"
      ? "embarque_aberto"
      : input.action === "reembolsar"
        ? "reembolsado"
        : "cancelado";

  ticket.status = nextStatus;
  return { ok: true, ticket };
}

// ---------------------------------------------------------------------------
// OCORRÊNCIAS OPERACIONAIS
// ---------------------------------------------------------------------------

export async function listIncidents(): Promise<OcorrenciaTransporte[]> {
  return getStore().ocorrencias;
}

export async function createIncident(input: {
  title: string;
  description: string;
  category: OcorrenciaTransporte["category"];
  severity: IncidentSeverity;
  routeName?: string;
  vehicleCode?: string;
  reportedBy: string;
}): Promise<OcorrenciaTransporte> {
  const store = getStore();
  const num = String(store.ocorrencias.length + 16).padStart(3, "0");
  const inc: OcorrenciaTransporte = {
    id: `oco-${crypto.randomBytes(4).toString("hex")}`,
    code: `OCO-2026-${num}`,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    severity: input.severity,
    routeName: input.routeName?.trim() || undefined,
    vehicleCode: input.vehicleCode?.trim() || undefined,
    reportedBy: input.reportedBy.trim() || "Operador GW",
    status: "aberto",
    createdAt: new Date().toISOString(),
  };
  store.ocorrencias.unshift(inc);
  return inc;
}

export async function updateIncidentStatus(
  id: string,
  status: IncidentStatus,
): Promise<OcorrenciaTransporte | null> {
  const store = getStore();
  const inc = store.ocorrencias.find((o) => o.id === id);
  if (!inc) return null;
  inc.status = status;
  return inc;
}

// ---------------------------------------------------------------------------
// DASHBOARD & ANALYTICS
// ---------------------------------------------------------------------------

export async function getDashboardMetrics(): Promise<TransportDashboardMetrics> {
  const store = getStore();
  const ativos = store.bilhetes.filter((b) => b.status !== "cancelado" && b.status !== "reembolsado");
  const receitaBilhetes = ativos.reduce((acc, b) => acc + b.precoPagoFCFA, 0);
  // Base histórica acumulada + vendas em tempo real
  const receitaTotalFCFA = 18_420_000 + receitaBilhetes;
  const receitaHojeFCFA = 1_640_000 + receitaBilhetes;

  const totalCap = store.frota.reduce((acc, v) => acc + v.capacidadeTotal, 0);
  const totalOcup = store.frota.reduce((acc, v) => acc + v.assentosOcupados, 0);
  const ocupacaoMediaPct = totalCap > 0 ? Math.round((totalOcup / totalCap) * 100) : 0;

  const metodoMap: Record<string, { valor: number; quantidade: number }> = {
    "Orange Money": { valor: 8_420_000, quantidade: 1420 },
    "MTN MoMo": { valor: 4_850_000, quantidade: 860 },
    "GW Pay": { valor: 3_680_000, quantidade: 540 },
    "Dinheiro / Balcão": { valor: 1_150_000, quantidade: 280 },
    Cartão: { valor: 320_000, quantidade: 48 },
  };
  const metodoLabels: Record<MetodoPagamento, string> = {
    orange_money: "Orange Money",
    mtn_momo: "MTN MoMo",
    gw_pay: "GW Pay",
    dinheiro: "Dinheiro / Balcão",
    cartao: "Cartão",
  };
  for (const b of ativos) {
    const lbl = metodoLabels[b.metodoPagamento] || "Orange Money";
    metodoMap[lbl].valor += b.precoPagoFCFA;
    metodoMap[lbl].quantidade += 1;
  }

  const rotaMap = new Map<string, { valor: number; bilhetes: number }>();
  for (const r of store.rotas) {
    const shortName = `${r.origem.split("(")[0].trim()} → ${r.destino.split("(")[0].trim()}`;
    rotaMap.set(shortName, { valor: r.modalidade === "maritimo" ? 1_950_000 : 1_240_000, bilhetes: r.modalidade === "maritimo" ? 260 : 340 });
  }
  for (const b of ativos) {
    const shortName = b.rotaNome
      .split("→")
      .map((s) => s.split("(")[0].trim())
      .join(" → ");
    const cur = rotaMap.get(shortName) || { valor: 0, bilhetes: 0 };
    cur.valor += b.precoPagoFCFA;
    cur.bilhetes += 1;
    rotaMap.set(shortName, cur);
  }

  return {
    receitaTotalFCFA,
    receitaHojeFCFA,
    totalBilhetes: store.bilhetes.length,
    bilhetesValidados: store.bilhetes.filter((b) => b.status === "validado").length,
    bilhetesConfirmados: store.bilhetes.filter((b) => b.status === "confirmado" || b.status === "embarque_aberto").length,
    bilhetesCancelados: store.bilhetes.filter((b) => b.status === "cancelado" || b.status === "reembolsado").length,
    frotaTotal: store.frota.length,
    frotaEmTransito: store.frota.filter((v) => v.status === "em_transito" || v.status === "embarcando").length,
    frotaManutencao: store.frota.filter((v) => v.status === "manutencao").length,
    rotasAtivas: store.rotas.filter((r) => r.status === "ativa").length,
    motoristasAtivos: store.motoristas.filter((m) => m.status === "ativo" || m.status === "em_viagem").length,
    usuariosCadastrados: store.users.length,
    ocorrenciasAbertas: store.ocorrencias.filter((o) => o.status !== "resolvido").length,
    ocupacaoMediaPct,
    pontualidadePct: 91.4,
    receitaPorDia: [
      { dia: "Seg", rodoviario: 1_450_000, maritimo: 890_000, total: 2_340_000 },
      { dia: "Ter", rodoviario: 1_380_000, maritimo: 760_000, total: 2_140_000 },
      { dia: "Qua", rodoviario: 1_620_000, maritimo: 1_310_000, total: 2_930_000 },
      { dia: "Qui", rodoviario: 1_510_000, maritimo: 820_000, total: 2_330_000 },
      { dia: "Sex", rodoviario: 2_140_000, maritimo: 1_680_000, total: 3_820_000 },
      { dia: "Sáb", rodoviario: 1_890_000, maritimo: 1_120_000, total: 3_010_000 },
      {
        dia: "Hoje",
        rodoviario: 1_020_000 + ativos.filter((b) => b.modalidade === "rodoviario").reduce((s, b) => s + b.precoPagoFCFA, 0),
        maritimo: 620_000 + ativos.filter((b) => b.modalidade === "maritimo").reduce((s, b) => s + b.precoPagoFCFA, 0),
        total: receitaHojeFCFA,
      },
    ],
    receitaPorMetodo: Object.entries(metodoMap).map(([metodo, v]) => ({
      metodo,
      valor: v.valor,
      quantidade: v.quantidade,
    })),
    receitaPorRota: Array.from(rotaMap.entries())
      .map(([rota, v]) => ({ rota, valor: v.valor, bilhetes: v.bilhetes }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 6),
  };
}

// ---------------------------------------------------------------------------
// CHATBOT (PRONTO PARA PLUGAR API KEY EXTERNA)
// ---------------------------------------------------------------------------

export async function getChatbotConfig(): Promise<ChatbotConfigPublic> {
  return toPublicChatbot(getStore().chatbot);
}

export async function updateChatbotConfig(
  patch: Partial<{
    enabled: boolean;
    provider: ChatbotProvider;
    endpointUrl: string;
    model: string;
    apiKey: string;
    clearApiKey: boolean;
    whatsappEnabled: boolean;
    whatsappNumber: string;
    webWidgetEnabled: boolean;
    welcomeMessage: string;
    systemPrompt: string;
    temperature: number;
    updatedBy: string;
  }>,
): Promise<ChatbotConfigPublic> {
  const cfg = getStore().chatbot;
  if (patch.enabled !== undefined) cfg.enabled = patch.enabled;
  if (patch.provider !== undefined) cfg.provider = patch.provider;
  if (patch.endpointUrl !== undefined) cfg.endpointUrl = patch.endpointUrl.trim();
  if (patch.model !== undefined) cfg.model = patch.model.trim();
  if (patch.clearApiKey) {
    cfg.apiKey = "";
  } else if (patch.apiKey !== undefined && patch.apiKey.trim().length > 0) {
    cfg.apiKey = patch.apiKey.trim();
  }
  if (patch.whatsappEnabled !== undefined) cfg.whatsappEnabled = patch.whatsappEnabled;
  if (patch.whatsappNumber !== undefined) cfg.whatsappNumber = patch.whatsappNumber.trim();
  if (patch.webWidgetEnabled !== undefined) cfg.webWidgetEnabled = patch.webWidgetEnabled;
  if (patch.welcomeMessage !== undefined) cfg.welcomeMessage = patch.welcomeMessage;
  if (patch.systemPrompt !== undefined) cfg.systemPrompt = patch.systemPrompt;
  if (patch.temperature !== undefined) cfg.temperature = Number(patch.temperature);
  if (patch.updatedBy !== undefined) cfg.updatedBy = patch.updatedBy;
  cfg.updatedAt = new Date().toISOString();
  return toPublicChatbot(cfg);
}

function buildLiveTransportContext(store: TransportMemoryStore): string {
  const routesSummary = store.rotas
    .filter((r) => r.status === "ativa")
    .map(
      (r) =>
        `- [${r.code}] ${r.origem} → ${r.destino} (${r.modalidade}) | Econômica: ${r.precoFCFA.toLocaleString()} FCFA | Executiva: ${r.precoExecutivoFCFA.toLocaleString()} FCFA | Horários: ${r.horarios.join(", ")} (${r.diasOperacao})`,
    )
    .join("\n");

  const fleetSummary = store.frota
    .map((v) => `- ${v.identificador} (${v.nome}): ${v.status} na linha ${v.rotaNome}, próx. parada ${v.proximaParada}, ETA ${v.eta}`)
    .join("\n");

  const alerts = store.ocorrencias
    .filter((o) => o.status !== "resolvido")
    .map((o) => `- [${o.severity.toUpperCase()}] ${o.title}: ${o.description}`)
    .join("\n");

  return `DADOS AO VIVO DO GW TRANSPORT (${new Date().toISOString()}):
ROTAS ATIVAS:
${routesSummary}

FROTA EM OPERAÇÃO:
${fleetSummary}

ALERTAS OPERACIONAIS:
${alerts || "Nenhum alerta crítico no momento."}`;
}

function buildSimulatedReply(message: string, store: TransportMemoryStore): string {
  const text = message.toLowerCase();

  // Verifica se o usuário informou um código de bilhete ou QR
  const bilMatch = message.match(/GW-BIL-\d+|QR-\d+-[A-Z0-9]+/i);
  if (bilMatch) {
    const code = bilMatch[0].toUpperCase();
    const ticket = store.bilhetes.find(
      (b) => b.numeroBilhete.toUpperCase() === code || b.codigoValidacao.toUpperCase() === code,
    );
    if (ticket) {
      return `**Consulta de Bilhete (${ticket.numeroBilhete}):**\n• Passageiro: **${ticket.passageiroNome}**\n• Trajeto: ${ticket.rotaNome}\n• Data/Hora: ${ticket.dataViagem} às **${ticket.horarioPartida}** · Assento **${ticket.assento}** (${ticket.classe})\n• Status: **${ticket.status.toUpperCase()}**\n• Código QR: \`${ticket.codigoValidacao}\``;
    }
    return `Não encontrei nenhum bilhete com o código \`${code}\`. Verifique se digitou corretamente (ex: \`GW-BIL-88645\`).`;
  }

  if (text.includes("kuma") || text.includes("kriolu") || text.includes("crioulo") || text.includes("bu sta")) {
    return `**Kuma ku bu sta!** 🇬🇼 N é assistenti di **GW Transport**.\n\nN pudi djuda bu ku:\n• **Barkus pa Bubaque (7.500 FCFA) ku Bolama (4.500 FCFA)**\n• **Karus pa Bafatá (3.500 FCFA), Gabú (5.000 FCFA) ku Cacheu (2.800 FCFA)**\n• **Pagamentu ku Orange Money, MTN MoMo o GW Pay**\n\nKual viajen ku bu misti fazi aos?`;
  }

  if (text.includes("bubaque") || text.includes("bolama") || text.includes("bijag") || text.includes("barco") || text.includes("navio") || text.includes("marit")) {
    const maritimas = store.rotas.filter((r) => r.modalidade === "maritimo" && r.status === "ativa");
    const lines = maritimas.map(
      (r) =>
        `• **${r.origem} → ${r.destino}** (${r.operadora})\n  - Econômica: **${r.precoFCFA.toLocaleString()} FCFA** · Executiva: **${r.precoExecutivoFCFA.toLocaleString()} FCFA**\n  - Saídas: ${r.horarios.join(", ")} (${r.diasOperacao}) · Duração: ${r.duracaoEstimada}`,
    );
    return `**Travessias Marítimas — Arquipélago dos Bijagós:** 🚢\n\n${lines.join("\n\n")}\n\nVocê pode reservar o assento e pagar com **Orange Money, MTN MoMo ou GW Pay** direto na aba **Bilhetes & QR Code**.`;
  }

  if (text.includes("preco") || text.includes("preço") || text.includes("tarifa") || text.includes("horario") || text.includes("horário") || text.includes("rota") || text.includes("bafat") || text.includes("gab")) {
    const lines = store.rotas
      .filter((r) => r.status === "ativa")
      .slice(0, 6)
      .map(
        (r) =>
          `• **${r.origem.split("(")[0].trim()} → ${r.destino}**: ${r.precoFCFA.toLocaleString()} FCFA (Exec: ${r.precoExecutivoFCFA.toLocaleString()} FCFA) · Horários: ${r.horarios.slice(0, 3).join(", ")}`,
      );
    return `**Tarifário Oficial & Próximas Saídas (GW Transport):** 🚌🚢\n\n${lines.join("\n")}\n\nInforme o destino desejado ou acesse **Bilhetes & QR Code** para escolher o assento no mapa interativo.`;
  }

  if (text.includes("frota") || text.includes("rastre") || text.includes("onde") || text.includes("atraso") || text.includes("alerta")) {
    const emViagem = store.frota.filter((v) => v.status === "em_transito" || v.status === "embarcando");
    const lines = emViagem.map(
      (v) => `• **${v.identificador} (${v.nome})**: ${v.rotaNome} · Próx. parada: ${v.proximaParada} (ETA ${v.eta})`,
    );
    return `**Monitoramento em Tempo Real (${emViagem.length} unidades ativas):** 📍\n\n${lines.join("\n")}`;
  }

  if (text.includes("pag") || text.includes("orange") || text.includes("mtn") || text.includes("gw pay")) {
    return `**Meios de Pagamento Integrados no GW Transport:** 💳\n\n• **Orange Money Guiné-Bissau** (confirmação instantânea)\n• **MTN Mobile Money (MoMo)**\n• **GW Pay Digital Wallet**\n• **Cartão Bancário** e **Pagamento no Balcão do Terminal**\n\nApós a confirmação, o **Bilhete com QR Code** é emitido na hora e pode ser validado diretamente no embarque.`;
  }

  return `**Assistente GW Transport (transportes.gwdigitalcompany.com):** 🚌🚢\n\nAtualmente temos **${store.rotas.filter((r) => r.status === "ativa").length} rotas ativas** (rodoviárias e marítimas) e **${store.frota.filter((v) => v.status === "em_transito").length} veículos/navios em trânsito**.\n\nPosso ajudar com:\n• **Horários e tarifas** (ex: "Barcos para Bubaque" ou "Preços para Bafatá e Gabú")\n• **Consulta de bilhete** (envie um número como \`GW-BIL-88645\`)\n• **Status da frota e alertas de maré**\n• **Pagamentos Mobile Money**\n\n*(Nota: O conector de IA externa está 100% pronto — basta adicionar a sua API Key em **Central do Chatbot** para ativar respostas via LLM externo.)*`;
}

export async function processChatbotMessage(input: {
  message: string;
  history?: { role: "user" | "assistant"; content: string }[];
}): Promise<{
  reply: string;
  mode: "live_api" | "awaiting_api_key";
  provider: ChatbotProvider;
  model: string;
  warning?: string;
}> {
  const store = getStore();
  const cfg = store.chatbot;
  const apiKey = (cfg.apiKey || process.env.TRANSPORT_CHATBOT_API_KEY || "").trim();

  if (!apiKey) {
    return {
      reply: buildSimulatedReply(input.message, store),
      mode: "awaiting_api_key",
      provider: cfg.provider,
      model: cfg.model,
    };
  }

  const liveContext = buildLiveTransportContext(store);
  const fullSystemPrompt = `${cfg.systemPrompt}\n\n${liveContext}`;
  const history = (input.history || []).slice(-8);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      if (cfg.provider === "openai") {
        const res = await fetch(cfg.endpointUrl || "https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: cfg.model || "gpt-4o-mini",
            temperature: cfg.temperature,
            messages: [
              { role: "system", content: fullSystemPrompt },
              ...history,
              { role: "user", content: input.message },
            ],
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          return { reply, mode: "live_api", provider: cfg.provider, model: cfg.model };
        }
      } else if (cfg.provider === "anthropic") {
        const res = await fetch(cfg.endpointUrl || "https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: cfg.model || "claude-3-5-haiku-latest",
            max_tokens: 700,
            system: fullSystemPrompt,
            messages: [...history, { role: "user", content: input.message }],
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { content?: { text?: string }[] };
        const reply = data.content?.[0]?.text?.trim();
        if (reply) {
          return { reply, mode: "live_api", provider: cfg.provider, model: cfg.model };
        }
      } else if (cfg.provider === "gemini") {
        const modelName = cfg.model || "gemini-2.0-flash";
        const url =
          cfg.endpointUrl && cfg.endpointUrl.includes("generativelanguage")
            ? `${cfg.endpointUrl}?key=${encodeURIComponent(apiKey)}`
            : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: fullSystemPrompt }] },
            contents: [{ role: "user", parts: [{ text: input.message }] }],
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (reply) {
          return { reply, mode: "live_api", provider: cfg.provider, model: cfg.model };
        }
      } else if (cfg.provider === "custom_webhook") {
        const res = await fetch(cfg.endpointUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            message: input.message,
            history,
            systemPrompt: fullSystemPrompt,
            model: cfg.model,
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { reply?: string; message?: string; text?: string };
        const reply = (data.reply || data.message || data.text || "").trim();
        if (reply) {
          return { reply, mode: "live_api", provider: cfg.provider, model: cfg.model };
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro ao contactar API externa";
    return {
      reply: buildSimulatedReply(input.message, store),
      mode: "awaiting_api_key",
      provider: cfg.provider,
      model: cfg.model,
      warning: `Fallback local acionado (falha na API externa: ${msg}). Verifique a API Key e o Endpoint.`,
    };
  }

  return {
    reply: buildSimulatedReply(input.message, store),
    mode: "awaiting_api_key",
    provider: cfg.provider,
    model: cfg.model,
  };
}
