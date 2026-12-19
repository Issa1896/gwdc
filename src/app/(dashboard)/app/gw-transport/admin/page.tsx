"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Plus,
  Server,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { useTransport } from "@/lib/transport-store";
import type {
  IncidentSeverity,
  IncidentStatus,
  OcorrenciaTransporte,
  TransportRole,
} from "@/data/transport/types";

export default function AdminTransportPage() {
  const {
    state,
    user,
    carregarUsuarios,
    criarUsuarioAdmin,
    atualizarUsuarioAdmin,
    criarOcorrencia,
    atualizarOcorrencia,
  } = useTransport();

  const [tab, setTab] = useState<"usuarios" | "ocorrencias" | "sistema">("usuarios");
  const [modalUser, setModalUser] = useState(false);
  const [modalIncident, setModalIncident] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Novo usuário admin
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPhone, setUPhone] = useState("+245 955 ");
  const [uPass, setUPass] = useState("Transport@2026");
  const [uRole, setURole] = useState<TransportRole>("ADMIN_OPERADOR");
  const [uCompany, setUCompany] = useState("");
  const [uError, setUError] = useState<string | null>(null);

  // Nova ocorrência
  const [oTitle, setOTitle] = useState("");
  const [oDesc, setODesc] = useState("");
  const [oCat, setOCat] = useState<OcorrenciaTransporte["category"]>("clima_mare");
  const [oSev, setOSev] = useState<IncidentSeverity>("media");
  const [oRoute, setORoute] = useState("");
  const [oVeh, setOVeh] = useState("");

  useEffect(() => {
    carregarUsuarios();
  }, [carregarUsuarios]);

  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN_OPERADOR";

  if (!isAdmin) {
    return (
      <Alert tone="warning" title="Acesso restrito ao Painel Administrativo">
        O seu perfil atual ({user?.role}) não possui permissão de administrador. Entre com uma conta de Super Admin ou
        Operador Admin para gerir usuários e ocorrências.
      </Alert>
    );
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setUError(null);
    const res = await criarUsuarioAdmin({
      name: uName,
      email: uEmail,
      phone: uPhone,
      password: uPass,
      role: uRole,
      companyName: uCompany || undefined,
    });
    if (!res.ok) {
      setUError(res.error);
      return;
    }
    setModalUser(false);
    setUName("");
    setUEmail("");
    setUCompany("");
    setFeedback(`Usuário ${res.usuario.name} criado com sucesso!`);
  }

  async function handleCreateIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!oTitle.trim() || !oDesc.trim()) return;
    await criarOcorrencia({
      title: oTitle,
      description: oDesc,
      category: oCat,
      severity: oSev,
      routeName: oRoute || undefined,
      vehicleCode: oVeh || undefined,
    });
    setModalIncident(false);
    setOTitle("");
    setODesc("");
    setFeedback("Ocorrência operacional registrada e publicada no painel.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Painel Administrativo — GW Transport
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Controle de acessos (RBAC), usuários cadastrados, central de ocorrências e configuração do subdomínio.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setModalIncident(true)}>
            <AlertTriangle className="size-4" /> Registrar Ocorrência
          </Button>
          <Button onClick={() => setModalUser(true)} className="bg-sky-600 hover:bg-sky-700">
            <UserPlus className="size-4" /> Novo Usuário
          </Button>
        </div>
      </div>

      {feedback && (
        <Alert tone="success" title="Ação concluída">
          {feedback}
        </Alert>
      )}

      {/* Abas */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "usuarios", label: `Usuários & Permissões (${state.usuarios.length})`, icon: Users },
          { id: "ocorrencias", label: `Ocorrências & Alertas (${state.ocorrencias.length})`, icon: AlertTriangle },
          { id: "sistema", label: "Subdomínio & Infraestrutura", icon: Server },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-sky-600 text-white shadow-xs"
                  : "border border-border bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="size-4" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Usuários */}
      {tab === "usuarios" && (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-alt text-[11px] uppercase text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Usuário</th>
                  <th className="px-4 py-3">Contato & Empresa</th>
                  <th className="px-4 py-3">Perfil (RBAC)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.usuarios.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-alt/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink">{u.name}</p>
                      <p className="text-[11px] text-ink-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{u.phone}</p>
                      <p className="text-[10px] text-ink-faint">{u.companyName || "Conta Individual"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => atualizarUsuarioAdmin(u.id, { role: e.target.value as TransportRole })}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink"
                      >
                        <option value="SUPER_ADMIN">Super Admin</option>
                        <option value="ADMIN_OPERADOR">Operador Admin</option>
                        <option value="FISCAL_EMBARQUE">Fiscal de Embarque</option>
                        <option value="MOTORISTA">Motorista / Capitão</option>
                        <option value="PASSAGEIRO">Passageiro</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={u.status === "ativo" ? "success" : u.status === "pendente" ? "warning" : "danger"}
                        className="text-[9px] uppercase"
                      >
                        {u.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          atualizarUsuarioAdmin(u.id, { status: u.status === "ativo" ? "suspenso" : "ativo" })
                        }
                        className="text-[11px]"
                      >
                        {u.status === "ativo" ? "Suspender" : "Ativar"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: Ocorrências */}
      {tab === "ocorrencias" && (
        <div className="grid gap-4 md:grid-cols-2">
          {state.ocorrencias.map((o) => (
            <Card key={o.id} className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">{o.code}</span>
                    <Badge
                      tone={o.severity === "alta" || o.severity === "critica" ? "danger" : "warning"}
                      className="text-[9px] uppercase"
                    >
                      {o.severity}
                    </Badge>
                    <Badge tone={o.status === "resolvido" ? "success" : "info"} className="text-[9px] uppercase">
                      {o.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-ink">{o.title}</h3>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">{o.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-ink-muted">
                <span>
                  Reportado por: <strong className="text-ink">{o.reportedBy}</strong>
                  {o.vehicleCode ? ` · ${o.vehicleCode}` : ""}
                </span>
                <select
                  value={o.status}
                  onChange={(e) => atualizarOcorrencia(o.id, e.target.value as IncidentStatus)}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink"
                >
                  <option value="aberto">Aberto</option>
                  <option value="em_atendimento">Em Atendimento</option>
                  <option value="resolvido">Resolvido</option>
                </select>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 3: Subdomínio & Infraestrutura */}
      {tab === "sistema" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2.5">
              <Globe className="size-5 text-sky-600" />
              <div>
                <h3 className="font-display text-base font-bold text-ink">Configuração de Subdomínio Dedicado</h3>
                <p className="text-xs text-ink-muted">Middleware Next.js multi-tenant ativo no sistema GWDC</p>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-border bg-surface-alt p-4 text-xs">
              <p className="flex justify-between">
                <span className="text-ink-muted">Subdomínio Oficial:</span>
                <code className="font-mono font-bold text-sky-700 dark:text-sky-400">
                  transportes.gwdigitalcompany.com
                </code>
              </p>
              <p className="flex justify-between">
                <span className="text-ink-muted">Rota Interna GWDC:</span>
                <code className="font-mono text-ink">/app/gw-transport</code>
              </p>
              <p className="flex justify-between">
                <span className="text-ink-muted">Registro DNS (A / CNAME):</span>
                <code className="font-mono text-ink">transportes → 45.228.84.60</code>
              </p>
              <p className="flex justify-between">
                <span className="text-ink-muted">SSL / Reverse Proxy:</span>
                <Badge tone="success" className="text-[10px]">
                  Configurado em nginx.conf
                </Badge>
              </p>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="size-5 text-emerald-600" />
              <div>
                <h3 className="font-display text-base font-bold text-ink">Segurança, Auth & APIs</h3>
                <p className="text-xs text-ink-muted">Padrão pronto para produção e alta escala</p>
              </div>
            </div>
            <ul className="space-y-2 text-xs text-ink-muted">
              {[
                "Hashing de senhas com Node crypto.scrypt + salt aleatório",
                "Sessão stateless HMAC-SHA256 em cookie HttpOnly SameSite=Lax",
                "Schema Prisma/PostgreSQL com índices de consulta em todas as tabelas",
                "APIs REST v1 completas: auth, routes, fleet, drivers, tickets, incidents, users, chatbot",
                "Módulo de Chatbot desacoplado, faltando apenas inserir a API Key",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {/* Modal Novo Usuário */}
      {modalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-bold text-ink">Criar Novo Usuário</h3>
              <button type="button" onClick={() => setModalUser(false)} className="rounded p-1 text-ink-muted">
                <X className="size-5" />
              </button>
            </div>
            {uError && (
              <div className="mt-3">
                <Alert tone="danger" title="Erro">
                  {uError}
                </Alert>
              </div>
            )}
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink">Nome Completo *</label>
                <input
                  required
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">E-mail *</label>
                  <input
                    type="email"
                    required
                    value={uEmail}
                    onChange={(e) => setUEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Telefone *</label>
                  <input
                    required
                    value={uPhone}
                    onChange={(e) => setUPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Perfil RBAC</label>
                  <select
                    value={uRole}
                    onChange={(e) => setURole(e.target.value as TransportRole)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="SUPER_ADMIN">Super Admin</option>
                    <option value="ADMIN_OPERADOR">Operador Admin</option>
                    <option value="FISCAL_EMBARQUE">Fiscal Embarque</option>
                    <option value="MOTORISTA">Motorista / Capitão</option>
                    <option value="PASSAGEIRO">Passageiro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Senha Inicial *</label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={uPass}
                    onChange={(e) => setUPass(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">Empresa / Terminal</label>
                <input
                  value={uCompany}
                  onChange={(e) => setUCompany(e.target.value)}
                  placeholder="Opcional"
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalUser(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-sky-600 hover:bg-sky-700">
                  Criar Conta
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nova Ocorrência */}
      {modalIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-bold text-ink">Registrar Ocorrência Operacional</h3>
              <button type="button" onClick={() => setModalIncident(false)} className="rounded p-1 text-ink-muted">
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={handleCreateIncident} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink">Título *</label>
                <input
                  required
                  placeholder="Ex: Aviso de vento forte no Canal do Geba"
                  value={oTitle}
                  onChange={(e) => setOTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Categoria</label>
                  <select
                    value={oCat}
                    onChange={(e) => setOCat(e.target.value as OcorrenciaTransporte["category"])}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="clima_mare">Clima / Maré</option>
                    <option value="atraso">Atraso / Trânsito</option>
                    <option value="manutencao">Manutenção</option>
                    <option value="seguranca">Segurança</option>
                    <option value="lotacao">Lotação</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Severidade</label>
                  <select
                    value={oSev}
                    onChange={(e) => setOSev(e.target.value as IncidentSeverity)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                    <option value="critica">Crítica</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Rota afetada</label>
                  <input
                    placeholder="Ex: Bissau → Bubaque"
                    value={oRoute}
                    onChange={(e) => setORoute(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Unidade / Veículo</label>
                  <input
                    placeholder="Ex: GW-NAV-007"
                    value={oVeh}
                    onChange={(e) => setOVeh(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">Descrição Detalhada *</label>
                <textarea
                  required
                  rows={3}
                  value={oDesc}
                  onChange={(e) => setODesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalIncident(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-sky-600 hover:bg-sky-700">
                  <Plus className="size-3.5" /> Publicar Alerta
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
