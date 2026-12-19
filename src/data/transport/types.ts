export type ModalidadeTransporte = "rodoviario" | "maritimo" | "urbano";
export type BilheteStatus = "confirmado" | "embarque_aberto" | "validado" | "cancelado" | "reembolsado";
export type VeiculoStatus = "em_transito" | "embarcando" | "parado_estacao" | "manutencao";
export type RotaStatus = "ativa" | "suspensa" | "manutencao";
export type DriverStatus = "ativo" | "em_viagem" | "folga" | "suspenso";
export type IncidentSeverity = "baixa" | "media" | "alta" | "critica";
export type IncidentStatus = "aberto" | "em_atendimento" | "resolvido";
export type MetodoPagamento = "orange_money" | "mtn_momo" | "gw_pay" | "dinheiro" | "cartao";
export type ClasseBilhete = "economica" | "executiva";

export type TransportRole =
  | "SUPER_ADMIN"
  | "ADMIN_OPERADOR"
  | "FISCAL_EMBARQUE"
  | "MOTORISTA"
  | "PASSAGEIRO";

export interface TransportUserPublic {
  id: string;
  name: string;
  email: string;
  phone: string;
  documentNumber?: string;
  companyName?: string;
  role: TransportRole;
  status: "ativo" | "pendente" | "suspenso";
  lastLoginAt?: string;
  createdAt: string;
}

export interface Rota {
  id: string;
  code: string;
  origem: string;
  destino: string;
  modalidade: ModalidadeTransporte;
  operadora: string;
  distanciaKm: number;
  duracaoEstimada: string;
  precoFCFA: number;
  precoExecutivoFCFA: number;
  horarios: string[];
  paradas: string[];
  diasOperacao: string;
  status: RotaStatus;
}

export interface Motorista {
  id: string;
  fullName: string;
  licenseNumber: string;
  licenseCategory: string;
  phone: string;
  email?: string;
  rating: number;
  completedTrips: number;
  status: DriverStatus;
  veiculoAtual?: string;
}

export interface VeiculoFrota {
  id: string;
  identificador: string;
  nome: string;
  tipo: "Ônibus Interurbano" | "Navio de Passageiros" | "Ferryboat" | "Micro-ônibus (Toca-Toca)";
  operadora: string;
  rotaId: string;
  rotaNome: string;
  driverId?: string;
  driverName?: string;
  velocidadeAtual: string;
  proximaParada: string;
  eta: string;
  capacidadeTotal: number;
  assentosOcupados: number;
  combustivelPct: number;
  latitude: number;
  longitude: number;
  ultimaRevisao: string;
  status: VeiculoStatus;
}

export interface BilheteDigital {
  id: string;
  numeroBilhete: string;
  passageiroNome: string;
  passageiroBI: string;
  passageiroTelefone: string;
  passageiroEmail?: string;
  userId?: string;
  rotaId: string;
  rotaNome: string;
  modalidade: ModalidadeTransporte;
  classe: ClasseBilhete;
  dataViagem: string;
  horarioPartida: string;
  assento: string;
  bagagemKg: number;
  precoPagoFCFA: number;
  metodoPagamento: MetodoPagamento;
  referenciaPagamento: string;
  codigoValidacao: string;
  status: BilheteStatus;
  validadoPor?: string;
  validadoEm?: string;
  dataEmissao: string;
}

export interface OcorrenciaTransporte {
  id: string;
  code: string;
  title: string;
  description: string;
  category: "clima_mare" | "atraso" | "manutencao" | "seguranca" | "lotacao";
  severity: IncidentSeverity;
  routeName?: string;
  vehicleCode?: string;
  reportedBy: string;
  status: IncidentStatus;
  createdAt: string;
}

export type ChatbotProvider = "openai" | "anthropic" | "gemini" | "custom_webhook";

export interface ChatbotConfigPublic {
  id: string;
  enabled: boolean;
  provider: ChatbotProvider;
  endpointUrl: string;
  model: string;
  hasApiKey: boolean;
  apiKeyMasked: string;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  webWidgetEnabled: boolean;
  welcomeMessage: string;
  systemPrompt: string;
  temperature: number;
  updatedBy?: string;
  updatedAt: string;
}

export interface TransportDashboardMetrics {
  receitaTotalFCFA: number;
  receitaHojeFCFA: number;
  totalBilhetes: number;
  bilhetesValidados: number;
  bilhetesConfirmados: number;
  bilhetesCancelados: number;
  frotaTotal: number;
  frotaEmTransito: number;
  frotaManutencao: number;
  rotasAtivas: number;
  motoristasAtivos: number;
  usuariosCadastrados: number;
  ocorrenciasAbertas: number;
  ocupacaoMediaPct: number;
  pontualidadePct: number;
  receitaPorDia: { dia: string; rodoviario: number; maritimo: number; total: number }[];
  receitaPorMetodo: { metodo: string; valor: number; quantidade: number }[];
  receitaPorRota: { rota: string; valor: number; bilhetes: number }[];
}

export interface TransportState {
  rotas: Rota[];
  frota: VeiculoFrota[];
  motoristas: Motorista[];
  bilhetes: BilheteDigital[];
  ocorrencias: OcorrenciaTransporte[];
  usuarios: TransportUserPublic[];
  chatbot: ChatbotConfigPublic;
}
