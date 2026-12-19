"use client";

import { useState } from "react";
import { Bus, Fuel, MapPin, Navigation, Plus, Ship, Trash2, UserCheck, Wrench, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTransport } from "@/lib/transport-store";
import type { VeiculoFrota, VeiculoStatus } from "@/data/transport/types";

export default function FrotaPage() {
  const { state, user, criarVeiculo, atualizarStatusVeiculo, removerVeiculo } = useTransport();
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [modalAberto, setModalAberto] = useState(false);

  const [identificador, setIdentificador] = useState("GW-BUS-410");
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<VeiculoFrota["tipo"]>("Ônibus Interurbano");
  const [operadora, setOperadora] = useState("Expresso Nacional da Guiné");
  const [rotaId, setRotaId] = useState(state.rotas[0]?.id || "rot-01");
  const [driverId, setDriverId] = useState(state.motoristas[0]?.id || "");
  const [capacidadeTotal, setCapacidadeTotal] = useState(48);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN_OPERADOR";

  const frotaFiltrada = state.frota.filter((v) => {
    if (filtroTipo === "rodoviario") return v.tipo.includes("Ônibus") || v.tipo.includes("Micro");
    if (filtroTipo === "maritimo") return v.tipo.includes("Navio") || v.tipo.includes("Ferryboat");
    return true;
  });

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (!identificador.trim() || !nome.trim()) return;
    setSaving(true);
    await criarVeiculo({
      identificador,
      nome,
      tipo,
      operadora,
      rotaId,
      driverId: driverId || undefined,
      capacidadeTotal,
    });
    setSaving(false);
    setModalAberto(false);
    setNome("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Gestão de Frotas, GPS & Manutenção
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Monitoramento em tempo real de ônibus interurbanos, toca-tocas executivos, navios e ferryboats.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:outline-hidden"
          >
            <option value="todos">Toda a Frota ({state.frota.length})</option>
            <option value="rodoviario">Ônibus & Micro-ônibus</option>
            <option value="maritimo">Navios & Ferryboats</option>
          </select>

          {isAdmin && (
            <Button onClick={() => setModalAberto(true)} className="bg-sky-600 hover:bg-sky-700">
              <Plus className="size-4" /> Cadastrar Unidade
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {frotaFiltrada.map((v) => {
          const isMaritimo = v.tipo.includes("Navio") || v.tipo.includes("Ferry");
          const tone =
            v.status === "em_transito"
              ? "success"
              : v.status === "embarcando"
                ? "info"
                : v.status === "parado_estacao"
                  ? "warning"
                  : "danger";
          const ocupPct = Math.min(100, Math.round((v.assentosOcupados / Math.max(1, v.capacidadeTotal)) * 100));

          return (
            <Card key={v.id} className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`grid size-11 place-items-center rounded-xl ${
                      isMaritimo
                        ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300"
                        : "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300"
                    }`}
                  >
                    {isMaritimo ? <Ship className="size-6" /> : <Bus className="size-6" />}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
                        {v.identificador}
                      </span>
                      <Badge tone={tone} className="text-[10px] uppercase">
                        {v.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <h3 className="font-display text-sm font-bold text-ink">{v.nome}</h3>
                    <p className="text-xs text-ink-muted">
                      {v.tipo} · {v.operadora}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-mono text-xs font-bold text-ink">{v.velocidadeAtual}</span>
                  <p className="text-[10px] text-ink-muted">Telemetria</p>
                </div>
              </div>

              {/* Telemetria & Tripulação */}
              <div className="grid gap-2 rounded-xl border border-border bg-surface-muted/60 p-3.5 text-xs sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className="text-ink-muted">
                    Linha: <strong className="text-ink">{v.rotaNome}</strong>
                  </p>
                  <p className="inline-flex items-center gap-1 text-ink-muted">
                    <MapPin className="size-3.5 text-sky-600" /> Próx.: <strong className="text-ink">{v.proximaParada}</strong>
                  </p>
                  <p className="inline-flex items-center gap-1 text-ink-muted">
                    <UserCheck className="size-3.5 text-emerald-600" /> {v.driverName || "Sem tripulante designado"}
                  </p>
                </div>

                <div className="space-y-1.5 sm:text-right">
                  <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">ETA: {v.eta}</p>
                  <p className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted sm:justify-end">
                    <Navigation className="size-3" /> {v.latitude.toFixed(4)}, {v.longitude.toFixed(4)}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-ink-muted sm:justify-end">
                    <Fuel className="size-3 text-amber-600" /> Combustível: <strong>{v.combustivelPct}%</strong> · Rev.: {v.ultimaRevisao}
                  </p>
                </div>
              </div>

              {/* Barra de Ocupação + Controle de Status */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>
                    Ocupação: <strong className="text-ink">{v.assentosOcupados} / {v.capacidadeTotal}</strong> ({ocupPct}%)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={v.status}
                      onChange={(e) => atualizarStatusVeiculo(v.id, e.target.value as VeiculoStatus)}
                      className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium text-ink"
                    >
                      <option value="em_transito">Em Trânsito</option>
                      <option value="embarcando">Embarcando</option>
                      <option value="parado_estacao">Na Estação / Píer</option>
                      <option value="manutencao">Em Manutenção</option>
                    </select>

                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removerVeiculo(v.id)}
                        className="text-danger hover:bg-danger/10"
                        title="Remover unidade"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className={`h-full rounded-full ${v.status === "manutencao" ? "bg-amber-500" : "bg-sky-600"}`}
                    style={{ width: `${ocupPct}%` }}
                  />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modal Cadastrar Veículo / Embarcação */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="size-4 text-sky-600" />
                <h3 className="font-display text-base font-bold text-ink">Cadastrar Veículo ou Embarcação</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="rounded p-1 text-ink-muted hover:bg-surface-strong"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleAddVehicle} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Código / Matrícula *</label>
                  <input
                    required
                    value={identificador}
                    onChange={(e) => setIdentificador(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Tipo *</label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as VeiculoFrota["tipo"])}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="Ônibus Interurbano">Ônibus Interurbano</option>
                    <option value="Micro-ônibus (Toca-Toca)">Micro-ônibus (Toca-Toca)</option>
                    <option value="Navio de Passageiros">Navio de Passageiros</option>
                    <option value="Ferryboat">Ferryboat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Nome da Unidade *</label>
                <input
                  required
                  placeholder="Ex: Expresso Atlântico II"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Operadora</label>
                  <input
                    value={operadora}
                    onChange={(e) => setOperadora(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Capacidade (Assentos)</label>
                  <input
                    type="number"
                    min={8}
                    max={400}
                    value={capacidadeTotal}
                    onChange={(e) => setCapacidadeTotal(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Rota Designada</label>
                  <select
                    value={rotaId}
                    onChange={(e) => setRotaId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    {state.rotas.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.origem.split("(")[0]} → {r.destino}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Motorista / Capitão</label>
                  <select
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="">Sem designação</option>
                    {state.motoristas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalAberto(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={saving} className="bg-sky-600 hover:bg-sky-700">
                  Salvar na Frota
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
