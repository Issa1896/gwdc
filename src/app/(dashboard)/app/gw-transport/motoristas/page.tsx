"use client";

import { useState } from "react";
import { Award, Phone, Plus, ShieldCheck, Star, Trash2, UserCheck, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/progress";
import { useTransport } from "@/lib/transport-store";
import type { DriverStatus } from "@/data/transport/types";

export default function MotoristasPage() {
  const { state, user, criarMotorista, atualizarMotorista, removerMotorista } = useTransport();
  const [modalAberto, setModalAberto] = useState(false);

  const [fullName, setFullName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseCategory, setLicenseCategory] = useState("Categoria D — Ônibus Interurbano");
  const [phone, setPhone] = useState("+245 9");
  const [email, setEmail] = useState("");
  const [veiculoAtual, setVeiculoAtual] = useState(state.frota[0]?.identificador || "");
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN_OPERADOR";

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !licenseNumber.trim()) return;
    setSaving(true);
    await criarMotorista({ fullName, licenseNumber, licenseCategory, phone, email: email || undefined, veiculoAtual });
    setSaving(false);
    setModalAberto(false);
    setFullName("");
    setLicenseNumber("");
    setEmail("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Motoristas & Capitães Marítimos
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Gestão de licenças rodoviárias, cartas marítimas dos Bijagós, escalas e avaliações de viagem.
          </p>
        </div>

        {isAdmin && (
          <Button onClick={() => setModalAberto(true)} className="bg-sky-600 hover:bg-sky-700">
            <Plus className="size-4" /> Cadastrar Tripulante
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.motoristas.map((m) => (
          <Card key={m.id} className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={m.fullName} />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">{m.fullName}</h3>
                  <p className="text-[11px] text-ink-muted">{m.licenseCategory}</p>
                </div>
              </div>
              <Badge
                tone={
                  m.status === "em_viagem"
                    ? "success"
                    : m.status === "ativo"
                      ? "info"
                      : m.status === "folga"
                        ? "warning"
                        : "danger"
                }
                className="text-[9px] uppercase"
              >
                {m.status.replace("_", " ")}
              </Badge>
            </div>

            <div className="space-y-1.5 rounded-xl border border-border bg-surface-muted/60 p-3 text-xs">
              <p className="flex items-center justify-between text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="size-3.5 text-sky-600" /> Licença:
                </span>
                <strong className="font-mono text-ink">{m.licenseNumber}</strong>
              </p>
              <p className="flex items-center justify-between text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <Phone className="size-3.5 text-emerald-600" /> Contato:
                </span>
                <strong className="text-ink">{m.phone}</strong>
              </p>
              <p className="flex items-center justify-between text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="size-3.5 text-brand-600" /> Unidade:
                </span>
                <strong className="font-mono text-sky-700 dark:text-sky-400">
                  {m.veiculoAtual || "Disponível"}
                </strong>
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <Star className="size-3.5 fill-amber-500 text-amber-500" /> {m.rating.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <Award className="size-3.5" /> {m.completedTrips} viagens
                </span>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={m.status}
                    onChange={(e) => atualizarMotorista(m.id, { status: e.target.value as DriverStatus })}
                    className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] text-ink"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="em_viagem">Em Viagem</option>
                    <option value="folga">Folga</option>
                    <option value="suspenso">Suspenso</option>
                  </select>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removerMotorista(m.id)}
                    className="text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-bold text-ink">Novo Motorista / Capitão</h3>
              <button type="button" onClick={() => setModalAberto(false)} className="rounded p-1 text-ink-muted">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink">Nome Completo *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Nº Licença / Carta *</label>
                  <input
                    required
                    placeholder="CNH-GW-..."
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Telefone *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">Categoria / Habilitação</label>
                <select
                  value={licenseCategory}
                  onChange={(e) => setLicenseCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                >
                  <option value="Categoria D — Ônibus Interurbano">Categoria D — Ônibus Interurbano</option>
                  <option value="Categoria D — Longa Distância">Categoria D — Longa Distância</option>
                  <option value="Capitão de Cabotagem & Bijagós">Capitão de Cabotagem & Bijagós</option>
                  <option value="Mestre de Embarcação Ferry">Mestre de Embarcação Ferry</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">E-mail (opcional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink">Unidade Designada</label>
                  <select
                    value={veiculoAtual}
                    onChange={(e) => setVeiculoAtual(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="">Sem unidade</option>
                    {state.frota.map((v) => (
                      <option key={v.id} value={v.identificador}>
                        {v.identificador} — {v.nome}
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
                  Salvar Cadastro
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
