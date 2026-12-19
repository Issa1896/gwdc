"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { TRANSPORT_SEED } from "@/data/transport";
import type {
  BilheteDigital,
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
  TransportState,
  TransportUserPublic,
  VeiculoFrota,
  VeiculoStatus,
} from "@/data/transport/types";

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
      credentials: "include",
    });
    const json = (await res.json()) as ApiEnvelope<T>;
    if (!res.ok || !json.success || !json.data) {
      return { ok: false, error: json.error?.message || `Erro HTTP ${res.status}` };
    }
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, error: "Falha de comunicação com o servidor GW Transport." };
  }
}

interface TransportContextValue {
  user: TransportUserPublic | null;
  authChecked: boolean;
  loading: boolean;
  state: TransportState;
  metrics: TransportDashboardMetrics | null;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: true; user: TransportUserPublic } | { ok: false; error: string }>;
  register: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    documentNumber?: string;
    companyName?: string;
    role?: TransportRole;
  }) => Promise<{ ok: true; user: TransportUserPublic } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  comprarBilhete: (input: {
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
  }) => Promise<{ ok: true; bilhete: BilheteDigital } | { ok: false; error: string }>;
  acaoBilhete: (
    idOrCode: string,
    action: "validar" | "abrir_embarque" | "cancelar" | "reembolsar",
  ) => Promise<{ ok: true; bilhete: BilheteDigital } | { ok: false; error: string }>;
  criarRota: (input: {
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
  }) => Promise<{ ok: true; rota: Rota } | { ok: false; error: string }>;
  atualizarRota: (id: string, patch: Partial<Omit<Rota, "id">> & { status?: RotaStatus }) => Promise<boolean>;
  removerRota: (id: string) => Promise<boolean>;
  criarVeiculo: (input: {
    identificador: string;
    nome: string;
    tipo: VeiculoFrota["tipo"];
    operadora: string;
    rotaId: string;
    driverId?: string;
    capacidadeTotal: number;
    combustivelPct?: number;
  }) => Promise<{ ok: true; veiculo: VeiculoFrota } | { ok: false; error: string }>;
  atualizarStatusVeiculo: (veiculoId: string, status: VeiculoStatus) => Promise<boolean>;
  atualizarVeiculo: (veiculoId: string, patch: Partial<Omit<VeiculoFrota, "id">>) => Promise<boolean>;
  removerVeiculo: (veiculoId: string) => Promise<boolean>;
  criarMotorista: (input: {
    fullName: string;
    licenseNumber: string;
    licenseCategory: string;
    phone: string;
    email?: string;
    veiculoAtual?: string;
  }) => Promise<{ ok: true; motorista: Motorista } | { ok: false; error: string }>;
  atualizarMotorista: (id: string, patch: Partial<Omit<Motorista, "id">> & { status?: DriverStatus }) => Promise<boolean>;
  removerMotorista: (id: string) => Promise<boolean>;
  criarOcorrencia: (input: {
    title: string;
    description: string;
    category: OcorrenciaTransporte["category"];
    severity: IncidentSeverity;
    routeName?: string;
    vehicleCode?: string;
  }) => Promise<{ ok: true; ocorrencia: OcorrenciaTransporte } | { ok: false; error: string }>;
  atualizarOcorrencia: (id: string, status: IncidentStatus) => Promise<boolean>;
  carregarUsuarios: () => Promise<TransportUserPublic[]>;
  criarUsuarioAdmin: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: TransportRole;
    companyName?: string;
    documentNumber?: string;
  }) => Promise<{ ok: true; usuario: TransportUserPublic } | { ok: false; error: string }>;
  atualizarUsuarioAdmin: (
    id: string,
    patch: Partial<Pick<TransportUserPublic, "role" | "status" | "name" | "phone" | "companyName">>,
  ) => Promise<boolean>;
  salvarChatbotConfig: (patch: {
    enabled?: boolean;
    provider?: ChatbotProvider;
    endpointUrl?: string;
    model?: string;
    apiKey?: string;
    clearApiKey?: boolean;
    whatsappEnabled?: boolean;
    whatsappNumber?: string;
    webWidgetEnabled?: boolean;
    welcomeMessage?: string;
    systemPrompt?: string;
    temperature?: number;
  }) => Promise<{ ok: true; config: ChatbotConfigPublic } | { ok: false; error: string }>;
}

const TransportContext = createContext<TransportContextValue | null>(null);

export function TransportProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<TransportUserPublic | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<TransportState>(() => JSON.parse(JSON.stringify(TRANSPORT_SEED)));
  const [metrics, setMetrics] = useState<TransportDashboardMetrics | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{
      metrics: TransportDashboardMetrics;
      rotas: Rota[];
      frota: VeiculoFrota[];
      motoristas: Motorista[];
      bilhetes: BilheteDigital[];
      ocorrencias: OcorrenciaTransporte[];
      chatbot: ChatbotConfigPublic;
    }>("/api/v1/transport/dashboard");

    if (res.ok) {
      setMetrics(res.data.metrics);
      setState((prev) => ({
        ...prev,
        rotas: res.data.rotas,
        frota: res.data.frota,
        motoristas: res.data.motoristas,
        bilhetes: res.data.bilhetes,
        ocorrencias: res.data.ocorrencias,
        chatbot: res.data.chatbot,
      }));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const me = await apiFetch<{ authenticated: boolean; user: TransportUserPublic }>("/api/v1/transport/auth/me");
      if (!active) return;
      if (me.ok && me.data.user) {
        setUser(me.data.user);
      } else {
        setUser(null);
      }
      setAuthChecked(true);
      await refresh();
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ user: TransportUserPublic }>("/api/v1/transport/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) return res;
      setUser(res.data.user);
      await refresh();
      return { ok: true as const, user: res.data.user };
    },
    [refresh],
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      password: string;
      documentNumber?: string;
      companyName?: string;
      role?: TransportRole;
    }) => {
      const res = await apiFetch<{ user: TransportUserPublic }>("/api/v1/transport/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      setUser(res.data.user);
      await refresh();
      return { ok: true as const, user: res.data.user };
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    await apiFetch("/api/v1/transport/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const comprarBilhete = useCallback(
    async (input: {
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
    }) => {
      const res = await apiFetch<{ bilhete: BilheteDigital }>("/api/v1/transport/tickets", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      await refresh();
      return { ok: true as const, bilhete: res.data.bilhete };
    },
    [refresh],
  );

  const acaoBilhete = useCallback(
    async (idOrCode: string, action: "validar" | "abrir_embarque" | "cancelar" | "reembolsar") => {
      const res = await apiFetch<{ bilhete: BilheteDigital }>("/api/v1/transport/tickets", {
        method: "PATCH",
        body: JSON.stringify({ idOrCode, action }),
      });
      if (!res.ok) return res;
      await refresh();
      return { ok: true as const, bilhete: res.data.bilhete };
    },
    [refresh],
  );

  const criarRota = useCallback(
    async (input: {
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
    }) => {
      const res = await apiFetch<{ rota: Rota }>("/api/v1/transport/routes", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      await refresh();
      return { ok: true as const, rota: res.data.rota };
    },
    [refresh],
  );

  const atualizarRota = useCallback(
    async (id: string, patch: Partial<Omit<Rota, "id">> & { status?: RotaStatus }) => {
      const res = await apiFetch<{ rota: Rota }>("/api/v1/transport/routes", {
        method: "PATCH",
        body: JSON.stringify({ id, ...patch }),
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const removerRota = useCallback(
    async (id: string) => {
      const res = await apiFetch(`/api/v1/transport/routes?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const criarVeiculo = useCallback(
    async (input: {
      identificador: string;
      nome: string;
      tipo: VeiculoFrota["tipo"];
      operadora: string;
      rotaId: string;
      driverId?: string;
      capacidadeTotal: number;
      combustivelPct?: number;
    }) => {
      const res = await apiFetch<{ veiculo: VeiculoFrota }>("/api/v1/transport/fleet", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      await refresh();
      return { ok: true as const, veiculo: res.data.veiculo };
    },
    [refresh],
  );

  const atualizarVeiculo = useCallback(
    async (veiculoId: string, patch: Partial<Omit<VeiculoFrota, "id">>) => {
      const res = await apiFetch<{ veiculo: VeiculoFrota }>("/api/v1/transport/fleet", {
        method: "PATCH",
        body: JSON.stringify({ id: veiculoId, ...patch }),
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const atualizarStatusVeiculo = useCallback(
    async (veiculoId: string, status: VeiculoStatus) => atualizarVeiculo(veiculoId, { status }),
    [atualizarVeiculo],
  );

  const removerVeiculo = useCallback(
    async (veiculoId: string) => {
      const res = await apiFetch(`/api/v1/transport/fleet?id=${encodeURIComponent(veiculoId)}`, {
        method: "DELETE",
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const criarMotorista = useCallback(
    async (input: {
      fullName: string;
      licenseNumber: string;
      licenseCategory: string;
      phone: string;
      email?: string;
      veiculoAtual?: string;
    }) => {
      const res = await apiFetch<{ motorista: Motorista }>("/api/v1/transport/drivers", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      await refresh();
      return { ok: true as const, motorista: res.data.motorista };
    },
    [refresh],
  );

  const atualizarMotorista = useCallback(
    async (id: string, patch: Partial<Omit<Motorista, "id">> & { status?: DriverStatus }) => {
      const res = await apiFetch<{ motorista: Motorista }>("/api/v1/transport/drivers", {
        method: "PATCH",
        body: JSON.stringify({ id, ...patch }),
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const removerMotorista = useCallback(
    async (id: string) => {
      const res = await apiFetch(`/api/v1/transport/drivers?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const criarOcorrencia = useCallback(
    async (input: {
      title: string;
      description: string;
      category: OcorrenciaTransporte["category"];
      severity: IncidentSeverity;
      routeName?: string;
      vehicleCode?: string;
    }) => {
      const res = await apiFetch<{ ocorrencia: OcorrenciaTransporte }>("/api/v1/transport/incidents", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      await refresh();
      return { ok: true as const, ocorrencia: res.data.ocorrencia };
    },
    [refresh],
  );

  const atualizarOcorrencia = useCallback(
    async (id: string, status: IncidentStatus) => {
      const res = await apiFetch<{ ocorrencia: OcorrenciaTransporte }>("/api/v1/transport/incidents", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) await refresh();
      return res.ok;
    },
    [refresh],
  );

  const carregarUsuarios = useCallback(async () => {
    const res = await apiFetch<{ usuarios: TransportUserPublic[] }>("/api/v1/transport/users");
    if (res.ok) {
      setState((prev) => ({ ...prev, usuarios: res.data.usuarios }));
      return res.data.usuarios;
    }
    return [];
  }, []);

  const criarUsuarioAdmin = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      password: string;
      role: TransportRole;
      companyName?: string;
      documentNumber?: string;
    }) => {
      const res = await apiFetch<{ usuario: TransportUserPublic }>("/api/v1/transport/users", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) return res;
      await carregarUsuarios();
      return { ok: true as const, usuario: res.data.usuario };
    },
    [carregarUsuarios],
  );

  const atualizarUsuarioAdmin = useCallback(
    async (
      id: string,
      patch: Partial<Pick<TransportUserPublic, "role" | "status" | "name" | "phone" | "companyName">>,
    ) => {
      const res = await apiFetch<{ usuario: TransportUserPublic }>("/api/v1/transport/users", {
        method: "PATCH",
        body: JSON.stringify({ id, ...patch }),
      });
      if (res.ok) await carregarUsuarios();
      return res.ok;
    },
    [carregarUsuarios],
  );

  const salvarChatbotConfig = useCallback(
    async (patch: {
      enabled?: boolean;
      provider?: ChatbotProvider;
      endpointUrl?: string;
      model?: string;
      apiKey?: string;
      clearApiKey?: boolean;
      whatsappEnabled?: boolean;
      whatsappNumber?: string;
      webWidgetEnabled?: boolean;
      welcomeMessage?: string;
      systemPrompt?: string;
      temperature?: number;
    }) => {
      const res = await apiFetch<{ config: ChatbotConfigPublic }>("/api/v1/transport/chatbot", {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      if (!res.ok) return res;
      setState((prev) => ({ ...prev, chatbot: res.data.config }));
      return { ok: true as const, config: res.data.config };
    },
    [],
  );

  return (
    <TransportContext.Provider
      value={{
        user,
        authChecked,
        loading,
        state,
        metrics,
        refresh,
        login,
        register,
        logout,
        comprarBilhete,
        acaoBilhete,
        criarRota,
        atualizarRota,
        removerRota,
        criarVeiculo,
        atualizarStatusVeiculo,
        atualizarVeiculo,
        removerVeiculo,
        criarMotorista,
        atualizarMotorista,
        removerMotorista,
        criarOcorrencia,
        atualizarOcorrencia,
        carregarUsuarios,
        criarUsuarioAdmin,
        atualizarUsuarioAdmin,
        salvarChatbotConfig,
      }}
    >
      {children}
    </TransportContext.Provider>
  );
}

export function useTransport() {
  const ctx = useContext(TransportContext);
  if (!ctx) throw new Error("useTransport deve ser usado dentro de um TransportProvider");
  return ctx;
}
