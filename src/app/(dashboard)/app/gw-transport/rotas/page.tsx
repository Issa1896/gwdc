"use client";

import { useState } from "react";
import { Bus, Clock, MapPin, PauseCircle, PlayCircle, Plus, Ship, Trash2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTransport } from "@/lib/transport-store";
import type { ModalidadeTransporte } from "@/data/transport/types";

export default function RotasPage() {
  const { state, user, criarRota, atualizarRota, removerRota } = useTransport();
  const [filtroModal, setFiltroModal] = useState("todas");
  const [modalAberto, setModalAberto] = useState(false);

  const [origem, setOrigem] = useState("Bissau (Terminal Central)");
  const [destino, setDestino] = useState("");
  const [modalidade, setModalidade] = useState<ModalidadeTransporte>("rodoviario");
  const [operadora, setOperadora] = useState("Expresso Nacional da Guiné");
  const [distanciaKm, setDistanciaKm] = useState(120);
  const [duracaoEstimada, setDuracaoEstimada] = useState("2h 15min");
  const [precoFCFA, setPrecoFCFA] = useState(3500);
  const [precoExecutivoFCFA, setPrecoExecutivoFCFA] = useState(5500);
  const [horarios, setHorarios] = useState("07:00, 11:00, 15:30");
  const [paradas, setParadas] = useState("Safim, Mansôa");
  const [diasOperacao, setDiasOperacao] = useState("Diário");
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN_OPERADOR";

  const rotasFiltradas = state.rotas.filter(
    (r) => filtroModal === "todas" || r.modalidade === filtroModal,
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!destino.trim()) return;
    setSaving(true);
    await criarRota({
      origem,
      destino,
      modalidade,
      operadora,
      distanciaKm,
      duracaoEstimada,
      precoFCFA,
      precoExecutivoFCFA,
      horarios: horarios
        .split(",")
        .map((h) => h.trim())
        .filter(Boolean),
      paradas: paradas
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean),
      diasOperacao,
    });
    setSaving(false);
    setModalAberto(false);
    setDestino("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Gestão de Rotas & Tarifário Oficial
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Linhas rodoviárias interurbanas e travessias marítimas oficiais com controle de horários e tarifas FCFA.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={filtroModal}
            onChange={(e) => setFiltroModal(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:outline-hidden"
          >
            <option value="todas">Todas as modalidades</option>
            <option value="rodoviario">Rodoviário</option>
            <option value="maritimo">Marítimo (Bijagós)</option>
          </select>

          {isAdmin && (
            <Button onClick={() => setModalAberto(true)} className="bg-sky-600 hover:bg-sky-700">
              <Plus className="size-4" /> Nova Rota
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {rotasFiltradas.map((r) => {
          const isMaritimo = r.modalidade === "maritimo";
          return (
            <Card key={r.id} className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`grid size-11 place-items-center rounded-xl ${
                      isMaritimo
                        ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300"
                        : "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300"
                    }`}
                  >
                    {isMaritimo ? <Ship className="size-5" /> : <Bus className="size-5" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-sky-700 dark:text-sky-400">
                        {r.code}
                      </span>
                      <Badge tone={r.status === "ativa" ? "success" : "warning"} className="text-[9px] uppercase">
                        {r.status}
                      </Badge>
                      <Badge tone="neutral" className="text-[9px]">
                        {r.diasOperacao}
                      </Badge>
                    </div>
                    <h3 className="font-display text-sm font-bold text-ink">
                      {r.origem} → {r.destino}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {r.operadora} · {r.distanciaKm} km · {r.duracaoEstimada}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-ink">{r.precoFCFA.toLocaleString()} FCFA</p>
                  <p className="text-[10px] text-ink-muted">Exec: {r.precoExecutivoFCFA.toLocaleString()} FCFA</p>
                </div>
              </div>

              {/* Paradas */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                <MapPin className="size-3.5 text-sky-600" />
                <span className="font-semibold text-ink">Paradas:</span>
                {r.paradas.map((p, i) => (
                  <span key={`${p}-${i}`} className="inline-flex items-center gap-1">
                    <span>{p}</span>
                    {i < r.paradas.length - 1 && <span className="text-ink-faint">→</span>}
                  </span>
                ))}
              </div>

              {/* Horários + Ações Admin */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Clock className="size-3.5 text-ink-faint" />
                  {r.horarios.map((h) => (
                    <span key={h} className="rounded bg-surface-strong px-2 py-0.5 font-mono text-[10px] text-ink">
                      {h}
                    </span>
                  ))}
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => atualizarRota(r.id, { status: r.status === "ativa" ? "suspensa" : "ativa" })}
                      className="gap-1 text-[11px]"
                    >
                      {r.status === "ativa" ? (
                        <>
                          <PauseCircle className="size-3.5" /> Pausar
                        </>
                      ) : (
                        <>
                          <PlayCircle className="size-3.5" /> Ativar
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removerRota(r.id)}
                      className="text-danger hover:bg-danger/10"
                      title="Remover rota"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modal Nova Rota */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-bold text-ink">Cadastrar Nova Rota</h3>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="rounded p-1 text-ink-muted hover:bg-surface-strong"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Origem *</label>
                  <input
                    required
                    value={origem}
                    onChange={(e) => setOrigem(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Destino *</label>
                  <input
                    required
                    placeholder="Ex: Farim / Quinhamel"
                    value={destino}
                    onChange={(e) => setDestino(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Modalidade</label>
                  <select
                    value={modalidade}
                    onChange={(e) => setModalidade(e.target.value as ModalidadeTransporte)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="rodoviario">Rodoviário</option>
                    <option value="maritimo">Marítimo (Ilhas)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Operadora *</label>
                  <input
                    required
                    value={operadora}
                    onChange={(e) => setOperadora(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-ink">Tarifa Econ. (FCFA)</label>
                  <input
                    type="number"
                    required
                    value={precoFCFA}
                    onChange={(e) => setPrecoFCFA(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Tarifa Exec. (FCFA)</label>
                  <input
                    type="number"
                    required
                    value={precoExecutivoFCFA}
                    onChange={(e) => setPrecoExecutivoFCFA(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Distância (km)</label>
                  <input
                    type="number"
                    value={distanciaKm}
                    onChange={(e) => setDistanciaKm(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Duração Estimada</label>
                  <input
                    value={duracaoEstimada}
                    onChange={(e) => setDuracaoEstimada(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Dias de Operação</label>
                  <input
                    value={diasOperacao}
                    onChange={(e) => setDiasOperacao(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Horários (separados por vírgula)</label>
                <input
                  value={horarios}
                  onChange={(e) => setHorarios(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Paradas Intermediárias</label>
                <input
                  value={paradas}
                  onChange={(e) => setParadas(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalAberto(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={saving} className="bg-sky-600 hover:bg-sky-700">
                  Salvar Rota
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
