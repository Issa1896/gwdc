"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Bus,
  Clock,
  Compass,
  Route,
  ShieldCheck,
  Ship,
  Sparkles,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTransport } from "@/lib/transport-store";
import { useTransportPath } from "@/lib/transport/subdomain";

export default function TransportDashboardPage() {
  const { state, metrics, user } = useTransport();
  const { to } = useTransportPath();

  const totalBilhetes = metrics?.totalBilhetes ?? state.bilhetes.length;
  const validados = metrics?.bilhetesValidados ?? state.bilhetes.filter((b) => b.status === "validado").length;
  const frotasAtivas = metrics?.frotaEmTransito ?? state.frota.filter((f) => f.status === "em_transito").length;
  const receitaTotal = metrics?.receitaTotalFCFA ?? 18_420_000;
  const ocupacaoMedia = metrics?.ocupacaoMediaPct ?? 72;
  const alertasAbertos = state.ocorrencias.filter((o) => o.status !== "resolvido");
  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN_OPERADOR";

  return (
    <div className="space-y-6">
      {/* Banner Executivo de Mobilidade */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-sky-900 to-brand-800 p-6 text-white shadow-xl sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/25 px-3 py-1 text-xs font-semibold text-sky-100 backdrop-blur-md">
                <Compass className="size-3.5 text-sky-300" /> transportes.gwdigitalcompany.com
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-200">
                Bem-vindo(a), {user?.name}
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Centro de Comando Nacional — GW Transport
            </h2>
            <p className="text-sm text-sky-100/90 sm:text-base">
              Bilhetagem eletrônica com mapa de assentos e QR Code, gestão de frotas rodoviárias e travessias marítimas
              oficiais para o Arquipélago dos Bijagós.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link href={to("/bilhetes")}>
                <Button className="bg-white text-navy-950 hover:bg-sky-50">
                  <Ticket className="size-4" /> Emitir / Validar Bilhete QR
                </Button>
              </Link>
              <Link href={to("/frota")}>
                <Button variant="outline" className="border-sky-300/40 text-white hover:bg-white/10">
                  <Route className="size-4" /> Monitorar Frotas & GPS
                </Button>
              </Link>
              {isAdmin && (
                <Link href={to("/admin")}>
                  <Button variant="outline" className="border-brand-300/40 text-white hover:bg-white/10">
                    <ShieldCheck className="size-4" /> Painel Administrativo
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-[260px]">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] text-sky-200">Ocupação Média</p>
              <p className="mt-1 font-display text-2xl font-bold">{ocupacaoMedia}%</p>
              <p className="text-[10px] text-emerald-300">Meta operacional &gt; 65%</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] text-sky-200">Pontualidade</p>
              <p className="mt-1 font-display text-2xl font-bold">{metrics?.pontualidadePct ?? 91.4}%</p>
              <p className="text-[10px] text-sky-200">Monitorado por GPS</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Faturamento Consolidado</p>
            <span className="grid size-9 place-items-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Sparkles className="size-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-ink">
              {(receitaTotal / 1_000_000).toFixed(2)}M FCFA
            </span>
            <Badge tone="success" className="text-[10px]">
              +16.4%
            </Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">Orange Money, MTN MoMo & GW Pay</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Bilhetes Emitidos</p>
            <span className="grid size-9 place-items-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <Ticket className="size-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-ink">{totalBilhetes}</span>
            <span className="inline-flex items-center text-xs font-semibold text-emerald-600">
              <TrendingUp className="mr-0.5 size-3" /> {validados} validados
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">Emissão instantânea com QR antifraude</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Frota em Operação</p>
            <span className="grid size-9 place-items-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Route className="size-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-ink">{state.frota.length}</span>
            <span className="text-xs font-medium text-emerald-600">{frotasAtivas} em rota/embarque</span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {state.rotas.filter((r) => r.status === "ativa").length} rotas ativas · {state.motoristas.length} tripulantes
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Chatbot & Atendimento</p>
            <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Bot className="size-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-xl font-bold text-ink">
              {state.chatbot.hasApiKey ? "API Conectada" : "Pronto p/ API"}
            </span>
            <Badge tone={state.chatbot.hasApiKey ? "success" : "warning"} className="text-[10px]">
              {state.chatbot.hasApiKey ? "LIVE" : "KEY PENDENTE"}
            </Badge>
          </div>
          <Link
            href={to("/chatbot")}
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
          >
            {state.chatbot.hasApiKey ? "Gerenciar integração" : "Inserir API Key do Chatbot"} <ArrowRight className="size-3" />
          </Link>
        </Card>
      </div>

      {/* Gráfico de Receita + Alertas Operacionais */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                Receita Diária — Rodoviário vs. Marítimo (FCFA)
              </h3>
              <p className="text-xs text-ink-muted">Evolução dos últimos 7 dias em toda a rede nacional</p>
            </div>
            {isAdmin && (
              <Link href={to("/financeiro")}>
                <Button variant="ghost" size="sm" className="gap-1 text-xs">
                  Relatório Financeiro <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics?.receitaPorDia ?? []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradRod" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradMar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B9E8A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0B9E8A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(Number(v) / 1_000_000).toFixed(1)}M`} />
                <Tooltip
                  formatter={(val) => [`${Number(val).toLocaleString()} FCFA`]}
                  contentStyle={{ borderRadius: 12, fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="rodoviario"
                  name="Rodoviário"
                  stroke="#0284c7"
                  strokeWidth={2}
                  fill="url(#gradRod)"
                />
                <Area
                  type="monotone"
                  dataKey="maritimo"
                  name="Marítimo (Bijagós)"
                  stroke="#0B9E8A"
                  strokeWidth={2}
                  fill="url(#gradMar)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Alertas & Ocorrências Ativas */}
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-ink">Alertas Operacionais</h3>
              <p className="text-xs text-ink-muted">Marés, manutenção e avisos de estrada</p>
            </div>
            {isAdmin && (
              <Link href={to("/admin")} className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400">
                Gerir
              </Link>
            )}
          </div>

          <Card className="divide-y divide-border p-0">
            {alertasAbertos.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">
                Nenhuma ocorrência pendente. Toda a rede operando normalmente.
              </div>
            ) : (
              alertasAbertos.slice(0, 4).map((o) => (
                <div key={o.id} className="space-y-1.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="size-3" /> {o.code}
                    </span>
                    <Badge
                      tone={o.severity === "alta" || o.severity === "critica" ? "danger" : "warning"}
                      className="text-[9px] uppercase"
                    >
                      {o.severity}
                    </Badge>
                  </div>
                  <p className="text-xs font-bold text-ink">{o.title}</p>
                  <p className="line-clamp-2 text-[11px] text-ink-muted">{o.description}</p>
                  {o.routeName && <p className="text-[10px] font-medium text-sky-700 dark:text-sky-400">{o.routeName}</p>}
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      {/* Rotas & Frota em Trânsito */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-ink">Rotas Oficiais & Próximas Saídas</h3>
              <p className="text-xs text-ink-muted">Tarifário oficial em FCFA — Classes Econômica e Executiva</p>
            </div>
            <Link href={to("/rotas")}>
              <Button variant="ghost" size="sm" className="gap-1 text-xs">
                Todas as rotas ({state.rotas.length}) <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {state.rotas.slice(0, 5).map((rota) => {
              const isMaritimo = rota.modalidade === "maritimo";
              return (
                <Card key={rota.id} className="p-4 transition hover:border-sky-500/40">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`grid size-10 place-items-center rounded-xl ${
                          isMaritimo
                            ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300"
                            : "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300"
                        }`}
                      >
                        {isMaritimo ? <Ship className="size-5" /> : <Bus className="size-5" />}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-sm font-bold text-ink">
                            {rota.origem} → {rota.destino}
                          </h4>
                          <Badge tone={isMaritimo ? "info" : "neutral"} className="text-[10px]">
                            {isMaritimo ? "Marítimo" : "Rodoviário"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {rota.operadora} · {rota.duracaoEstimada} ({rota.distanciaKm} km) · {rota.diasOperacao}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="font-display text-sm font-bold text-ink">
                          {rota.precoFCFA.toLocaleString()} FCFA
                        </span>
                        <p className="text-[10px] text-ink-muted">
                          Exec.: {rota.precoExecutivoFCFA.toLocaleString()} FCFA
                        </p>
                      </div>

                      <Link href={`${to("/bilhetes")}?rota=${rota.id}`}>
                        <Button size="sm" className="bg-sky-600 text-xs hover:bg-sky-700">
                          Reservar
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5 text-[11px] text-ink-muted">
                    <Clock className="size-3 text-ink-faint" />
                    <span className="font-semibold text-ink">Partidas:</span>
                    {rota.horarios.map((h) => (
                      <span
                        key={h}
                        className="rounded bg-surface-strong px-2 py-0.5 font-mono text-[10px] font-medium text-ink"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Coluna Direita: Frota Live */}
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-ink">Frota em Tempo Real</h3>
              <p className="text-xs text-ink-muted">Status operacional & ocupação</p>
            </div>
            <Link href={to("/frota")} className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400">
              Ver frota
            </Link>
          </div>

          <Card className="divide-y divide-border p-0">
            {state.frota.slice(0, 5).map((v) => {
              const pct = Math.min(100, Math.round((v.assentosOcupados / Math.max(1, v.capacidadeTotal)) * 100));
              return (
                <div key={v.id} className="space-y-2 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-ink">{v.identificador}</span>
                    <Badge
                      tone={
                        v.status === "em_transito"
                          ? "success"
                          : v.status === "embarcando"
                            ? "info"
                            : v.status === "manutencao"
                              ? "danger"
                              : "warning"
                      }
                      className="text-[9px]"
                    >
                      {v.status.replace("_", " ").toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-xs font-semibold text-ink">{v.nome}</p>
                  <div className="flex items-center justify-between text-[11px] text-ink-muted">
                    <span className="truncate">Próx.: {v.proximaParada}</span>
                    <span className="shrink-0 font-mono text-sky-700 dark:text-sky-400">{v.eta}</span>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-ink-faint">
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3" /> {v.assentosOcupados}/{v.capacidadeTotal} assentos
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-strong">
                      <div className="h-full rounded-full bg-sky-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>
        </div>
      </div>
    </div>
  );
}
