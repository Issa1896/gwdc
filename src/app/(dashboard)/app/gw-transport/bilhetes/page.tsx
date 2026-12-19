"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Ban,
  Bus,
  CheckCircle2,
  Download,
  Luggage,
  Plus,
  Printer,
  RotateCcw,
  ScanLine,
  Search,
  Ship,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { TicketQrSvg } from "@/components/transport/qr-code";
import { useTransport } from "@/lib/transport-store";
import { formatDate } from "@/lib/utils";
import type { BilheteDigital, ClasseBilhete, MetodoPagamento } from "@/data/transport/types";

const SEAT_ROWS = [1, 2, 3, 4, 5, 6, 7, 8];
const SEAT_COLS = ["A", "B", "C", "D"];

export default function BilhetesPage() {
  return (
    <Suspense>
      <BilhetesContent />
    </Suspense>
  );
}

function BilhetesContent() {
  const searchParams = useSearchParams();
  const { state, user, comprarBilhete, acaoBilhete } = useTransport();

  const [busca, setBusca] = useState("");
  const [modalidadeFiltro, setModalidadeFiltro] = useState("todas");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [selectedId, setSelectedId] = useState<string>(state.bilhetes[0]?.id || "");
  const [modalCompraAberto, setModalCompraAberto] = useState(false);

  // Validador rápido de QR Code na catraca
  const [codigoScanner, setCodigoScanner] = useState("");
  const [scannerFeedback, setScannerFeedback] = useState<{ tone: "success" | "danger"; msg: string } | null>(null);

  // Formulário de Emissão
  const [nome, setNome] = useState("");
  const [bi, setBi] = useState("");
  const [telefone, setTelefone] = useState("+245 9");
  const [rotaId, setRotaId] = useState(state.rotas[0]?.id || "rot-01");
  const [classe, setClasse] = useState<ClasseBilhete>("economica");
  const [dataViagem, setDataViagem] = useState(() => new Date().toISOString().split("T")[0]);
  const [horario, setHorario] = useState(state.rotas[0]?.horarios[0] || "08:30");
  const [assento, setAssento] = useState("3A");
  const [bagagemKg, setBagagemKg] = useState(15);
  const [metodoPagamento, setMetodoPagamento] = useState<MetodoPagamento>("orange_money");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const queryRota = searchParams.get("rota");
    if (queryRota && state.rotas.some((r) => r.id === queryRota)) {
      setRotaId(queryRota);
      const found = state.rotas.find((r) => r.id === queryRota);
      if (found?.horarios[0]) setHorario(found.horarios[0]);
      setModalCompraAberto(true);
    }
  }, [searchParams, state.rotas]);

  useEffect(() => {
    if (user && !nome) {
      setNome(user.name);
      setTelefone(user.phone || "+245 955 ");
      setBi(user.documentNumber || "");
    }
  }, [user, nome]);

  const bilhetesFiltrados = useMemo(() => {
    return state.bilhetes.filter((b) => {
      const q = busca.toLowerCase();
      const matchBusca =
        b.numeroBilhete.toLowerCase().includes(q) ||
        b.codigoValidacao.toLowerCase().includes(q) ||
        b.passageiroNome.toLowerCase().includes(q) ||
        b.rotaNome.toLowerCase().includes(q);
      const matchModalidade = modalidadeFiltro === "todas" || b.modalidade === modalidadeFiltro;
      const matchStatus = statusFiltro === "todos" || b.status === statusFiltro;
      return matchBusca && matchModalidade && matchStatus;
    });
  }, [state.bilhetes, busca, modalidadeFiltro, statusFiltro]);

  const bilheteSelecionado: BilheteDigital | undefined =
    state.bilhetes.find((b) => b.id === selectedId) || bilhetesFiltrados[0] || state.bilhetes[0];

  const rotaEscolhida = state.rotas.find((r) => r.id === rotaId) || state.rotas[0];

  // Assentos já ocupados na mesma rota + data + horário
  const occupiedSeats = useMemo(() => {
    return new Set(
      state.bilhetes
        .filter(
          (b) =>
            b.rotaId === rotaId &&
            b.dataViagem === dataViagem &&
            b.horarioPartida === horario &&
            b.status !== "cancelado" &&
            b.status !== "reembolsado",
        )
        .map((b) => b.assento.toUpperCase()),
    );
  }, [state.bilhetes, rotaId, dataViagem, horario]);

  const precoBase = classe === "executiva" ? rotaEscolhida?.precoExecutivoFCFA || 5500 : rotaEscolhida?.precoFCFA || 3500;
  const extraBagagem = bagagemKg > 20 ? (bagagemKg - 20) * 200 : 0;
  const precoTotal = precoBase + extraBagagem;

  async function handleComprar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setFormError(null);
    setSubmitting(true);

    const res = await comprarBilhete({
      passageiroNome: nome,
      passageiroBI: bi || "GW-NACIONAL",
      passageiroTelefone: telefone,
      rotaId,
      classe,
      dataViagem,
      horarioPartida: horario,
      assento,
      bagagemKg,
      metodoPagamento,
    });

    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setSelectedId(res.bilhete.id);
    setModalCompraAberto(false);
  }

  async function handleTicketAction(
    code: string,
    action: "validar" | "abrir_embarque" | "cancelar" | "reembolsar",
  ) {
    const res = await acaoBilhete(code, action);
    if (!res.ok) {
      setScannerFeedback({ tone: "danger", msg: res.error });
    } else {
      setSelectedId(res.bilhete.id);
      setScannerFeedback({
        tone: "success",
        msg: `Bilhete ${res.bilhete.numeroBilhete} atualizado para: ${res.bilhete.status.replace("_", " ").toUpperCase()}.`,
      });
    }
  }

  async function handleScannerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!codigoScanner.trim()) return;
    await handleTicketAction(codigoScanner.trim(), "validar");
    setCodigoScanner("");
  }

  function handleDownloadReceipt(b: BilheteDigital) {
    const content = [
      "==============================================",
      "  GW TRANSPORT — CARTÃO DE EMBARQUE OFICIAL",
      "  transportes.gwdigitalcompany.com | GWDC",
      "==============================================",
      `Bilhete Nº:   ${b.numeroBilhete}`,
      `Código QR:    ${b.codigoValidacao}`,
      `Status:       ${b.status.toUpperCase()}`,
      `Passageiro:   ${b.passageiroNome}`,
      `Documento BI: ${b.passageiroBI}`,
      `Telefone:     ${b.passageiroTelefone}`,
      `Trajeto:      ${b.rotaNome}`,
      `Data / Hora:  ${b.dataViagem} às ${b.horarioPartida}`,
      `Classe:       ${b.classe.toUpperCase()} | Assento: ${b.assento}`,
      `Bagagem:      ${b.bagagemKg} kg`,
      `Valor Pago:   ${b.precoPagoFCFA.toLocaleString()} FCFA (${b.metodoPagamento})`,
      `Referência:   ${b.referenciaPagamento}`,
      "==============================================",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${b.numeroBilhete}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Bilhetes Digitais, Mapa de Assentos & Catraca QR
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Venda online com seleção real de assento, pagamento Mobile Money e validação instantânea no embarque.
          </p>
        </div>

        <Button onClick={() => setModalCompraAberto(true)} className="bg-sky-600 hover:bg-sky-700">
          <Plus className="size-4" /> Emitir Nova Passagem
        </Button>
      </div>

      {/* Validador de Embarque / Catraca QR */}
      <Card className="border-sky-500/25 bg-gradient-to-r from-sky-50/60 via-surface to-surface p-4 dark:from-sky-950/30">
        <form onSubmit={handleScannerSubmit} className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <span className="grid size-8 place-items-center rounded-lg bg-sky-600 text-white">
              <ScanLine className="size-4" />
            </span>
            <div>
              <p>Validador de Catraca / Embarque</p>
              <p className="text-[10px] font-normal text-ink-muted">Leia ou digite o código QR / Nº do bilhete</p>
            </div>
          </div>

          <input
            type="text"
            placeholder="Ex: GW-BIL-88645 ou QR-88645-BB"
            value={codigoScanner}
            onChange={(e) => setCodigoScanner(e.target.value)}
            className="min-w-[220px] flex-1 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink focus:border-sky-600 focus:outline-hidden"
          />

          <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-700">
            <CheckCircle2 className="size-3.5" /> Validar Embarque
          </Button>
        </form>

        {scannerFeedback && (
          <div className="mt-3">
            <Alert tone={scannerFeedback.tone} title={scannerFeedback.tone === "success" ? "Validação concluída" : "Atenção"}>
              {scannerFeedback.msg}
            </Alert>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Lista de Bilhetes */}
        <div className="space-y-4 lg:col-span-6">
          <Card className="p-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[180px] flex-1">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  placeholder="Bilhete, QR, passageiro ou rota..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-xs text-ink placeholder:text-ink-faint focus:border-sky-600 focus:outline-hidden"
                />
              </div>

              <select
                value={modalidadeFiltro}
                onChange={(e) => setModalidadeFiltro(e.target.value)}
                className="rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-ink focus:outline-hidden"
              >
                <option value="todas">Todos modais</option>
                <option value="rodoviario">Rodoviário</option>
                <option value="maritimo">Marítimo</option>
              </select>

              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value)}
                className="rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-ink focus:outline-hidden"
              >
                <option value="todos">Todos status</option>
                <option value="confirmado">Confirmado</option>
                <option value="embarque_aberto">Embarque aberto</option>
                <option value="validado">Validado</option>
                <option value="cancelado">Cancelado</option>
              </select>
            </div>
          </Card>

          <div className="space-y-2.5">
            {bilhetesFiltrados.map((b) => {
              const isSelected = bilheteSelecionado?.id === b.id;
              const tone =
                b.status === "validado"
                  ? "success"
                  : b.status === "embarque_aberto"
                    ? "info"
                    : b.status === "cancelado" || b.status === "reembolsado"
                      ? "danger"
                      : "neutral";

              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    isSelected
                      ? "border-sky-600 bg-sky-50/50 dark:bg-sky-950/35"
                      : "border-border bg-surface hover:border-sky-500/35"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                        b.modalidade === "maritimo"
                          ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300"
                          : "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300"
                      }`}
                    >
                      {b.modalidade === "maritimo" ? <Ship className="size-5" /> : <Bus className="size-5" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
                          {b.numeroBilhete}
                        </span>
                        <Badge tone={tone} className="text-[9px] uppercase">
                          {b.status.replace("_", " ")}
                        </Badge>
                        {b.classe === "executiva" && (
                          <Badge tone="warning" className="text-[9px] uppercase">
                            Executiva
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs font-bold text-ink">{b.passageiroNome}</p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {b.rotaNome} · {b.horarioPartida} · Assento {b.assento}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="font-mono text-xs font-bold text-ink">
                      {b.precoPagoFCFA.toLocaleString()} FCFA
                    </span>
                    <p className="text-[10px] text-ink-faint">{b.dataViagem}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cartão de Embarque com QR Code Real */}
        <div className="lg:col-span-6">
          {bilheteSelecionado && (
            <div className="sticky top-20 space-y-4">
              <Card className="relative overflow-hidden border-2 border-sky-600/30 bg-surface p-6 shadow-xl sm:p-7">
                <div className="flex items-start justify-between border-b border-border pb-4">
                  <div>
                    <span className="text-[10px] font-bold tracking-widest text-sky-600 uppercase dark:text-sky-400">
                      GW TRANSPORT · GUINÉ-BISSAU
                    </span>
                    <h3 className="font-display text-lg font-bold text-ink">Cartão de Embarque Digital</h3>
                    <p className="text-[11px] text-ink-muted">transportes.gwdigitalcompany.com</p>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
                      {bilheteSelecionado.numeroBilhete}
                    </span>
                    <Badge
                      tone={
                        bilheteSelecionado.status === "validado"
                          ? "success"
                          : bilheteSelecionado.status === "cancelado" || bilheteSelecionado.status === "reembolsado"
                            ? "danger"
                            : "info"
                      }
                      className="mt-1 block text-[10px]"
                    >
                      {bilheteSelecionado.status === "validado"
                        ? "EMBARCADO"
                        : bilheteSelecionado.status === "cancelado"
                          ? "CANCELADO"
                          : bilheteSelecionado.status === "reembolsado"
                            ? "REEMBOLSADO"
                            : "VÁLIDO PARA EMBARQUE"}
                    </Badge>
                  </div>
                </div>

                <div className="my-5 space-y-4">
                  <div className="rounded-xl border border-border bg-surface-muted/60 p-4">
                    <p className="text-[10px] font-semibold text-ink-muted uppercase">Trajeto / Linha Oficial</p>
                    <p className="font-display text-base font-bold text-ink sm:text-lg">
                      {bilheteSelecionado.rotaNome}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="block text-[10px] text-ink-muted">Passageiro</span>
                      <strong className="text-ink">{bilheteSelecionado.passageiroNome}</strong>
                      <span className="block text-[10px] text-ink-faint">{bilheteSelecionado.passageiroBI}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-muted">Data da Viagem</span>
                      <strong className="text-ink">{formatDate(bilheteSelecionado.dataViagem)}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-muted">Partida</span>
                      <strong className="font-mono text-sm text-sky-700 dark:text-sky-400">
                        {bilheteSelecionado.horarioPartida}
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 border-t border-border/80 pt-3 text-xs">
                    <div>
                      <span className="block text-[10px] text-ink-muted">Assento</span>
                      <strong className="font-mono text-base text-ink">{bilheteSelecionado.assento}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-muted">Classe</span>
                      <strong className="capitalize text-ink">{bilheteSelecionado.classe}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-muted">Bagagem</span>
                      <strong className="inline-flex items-center gap-1 text-ink">
                        <Luggage className="size-3" /> {bilheteSelecionado.bagagemKg}kg
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-muted">Tarifa</span>
                      <strong className="text-ink">{bilheteSelecionado.precoPagoFCFA.toLocaleString()} FCFA</strong>
                    </div>
                  </div>
                </div>

                {/* QR Code Real */}
                <div className="flex items-center justify-between gap-4 border-t-2 border-dashed border-border pt-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-ink">Código QR Antifraude</p>
                    <p className="text-[11px] text-ink-muted">
                      Apresente ao fiscal no embarque rodoviário ou no Porto de Pindjiguiti.
                    </p>
                    <p className="font-mono text-[11px] font-bold text-sky-700 dark:text-sky-400">
                      {bilheteSelecionado.codigoValidacao}
                    </p>
                    <p className="font-mono text-[10px] text-ink-faint">
                      Ref. Pag.: {bilheteSelecionado.referenciaPagamento} ({bilheteSelecionado.metodoPagamento})
                    </p>
                    {bilheteSelecionado.validadoPor && (
                      <p className="text-[10px] font-semibold text-emerald-600">
                        Validado por: {bilheteSelecionado.validadoPor}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 rounded-xl border border-border bg-white p-1.5 shadow-sm">
                    <TicketQrSvg value={bilheteSelecionado.codigoValidacao} size={96} />
                  </div>
                </div>
              </Card>

              {/* Ações */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {bilheteSelecionado.status !== "validado" &&
                    bilheteSelecionado.status !== "cancelado" &&
                    bilheteSelecionado.status !== "reembolsado" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleTicketAction(bilheteSelecionado.numeroBilhete, "validar")}
                          className="gap-1.5 bg-emerald-600 text-xs hover:bg-emerald-700"
                        >
                          <ScanLine className="size-3.5" /> Validar Embarque
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTicketAction(bilheteSelecionado.numeroBilhete, "cancelar")}
                          className="gap-1 text-xs text-danger hover:bg-danger/10"
                        >
                          <Ban className="size-3.5" /> Cancelar
                        </Button>
                      </>
                    )}
                  {bilheteSelecionado.status === "cancelado" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleTicketAction(bilheteSelecionado.numeroBilhete, "reembolsar")}
                      className="gap-1 text-xs"
                    >
                      <RotateCcw className="size-3.5" /> Marcar Reembolsado
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5 text-xs">
                    <Printer className="size-3.5" /> Imprimir
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDownloadReceipt(bilheteSelecionado)}
                    className="gap-1.5 bg-sky-600 text-xs hover:bg-sky-700"
                  >
                    <Download className="size-3.5" /> Baixar Comprovante
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Emissão com Mapa Interativo de Assentos */}
      {modalCompraAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="my-6 w-full max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  Emissão de Passagem Eletrônica & Mapa de Assentos
                </h3>
                <p className="text-xs text-ink-muted">Escolha a rota, assento e método Mobile Money</p>
              </div>
              <button
                type="button"
                onClick={() => setModalCompraAberto(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-strong"
              >
                <X className="size-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-3">
                <Alert tone="danger" title="Erro na reserva">
                  {formError}
                </Alert>
              </div>
            )}

            <form onSubmit={handleComprar} className="mt-4 grid gap-5 md:grid-cols-12">
              {/* Campos do Passageiro e Rota */}
              <div className="space-y-3 md:col-span-7">
                <div>
                  <label className="block text-xs font-semibold text-ink">Nome Completo do Passageiro *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Malam Djassi"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-ink">BI / Passaporte</label>
                    <input
                      type="text"
                      placeholder="GW-109283-2026"
                      value={bi}
                      onChange={(e) => setBi(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink">Telefone *</label>
                    <input
                      type="text"
                      required
                      placeholder="+245 955 123 456"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">Rota Oficial *</label>
                  <select
                    value={rotaId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setRotaId(nextId);
                      const r = state.rotas.find((item) => item.id === nextId);
                      if (r?.horarios[0]) setHorario(r.horarios[0]);
                    }}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                  >
                    {state.rotas.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.origem} → {r.destino} ({r.precoFCFA.toLocaleString()} FCFA)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-ink">Data da Viagem</label>
                    <input
                      type="date"
                      required
                      value={dataViagem}
                      onChange={(e) => setDataViagem(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink">Horário</label>
                    <select
                      value={horario}
                      onChange={(e) => setHorario(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                    >
                      {(rotaEscolhida?.horarios || ["08:00", "14:00"]).map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-ink">Classe</label>
                    <select
                      value={classe}
                      onChange={(e) => setClasse(e.target.value as ClasseBilhete)}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                    >
                      <option value="economica">Econômica ({rotaEscolhida?.precoFCFA.toLocaleString()} FCFA)</option>
                      <option value="executiva">
                        Executiva ({rotaEscolhida?.precoExecutivoFCFA.toLocaleString()} FCFA)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink">Bagagem (kg)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={bagagemKg}
                      onChange={(e) => setBagagemKg(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">Pagamento</label>
                  <select
                    value={metodoPagamento}
                    onChange={(e) => setMetodoPagamento(e.target.value as MetodoPagamento)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-hidden"
                  >
                    <option value="orange_money">Orange Money Guiné-Bissau</option>
                    <option value="mtn_momo">MTN Mobile Money (MoMo)</option>
                    <option value="gw_pay">GW Pay Digital Wallet</option>
                    <option value="cartao">Cartão Bancário</option>
                    <option value="dinheiro">Dinheiro (Balcão do Terminal)</option>
                  </select>
                </div>
              </div>

              {/* Mapa de Assentos Interativo */}
              <div className="flex flex-col justify-between rounded-xl border border-border bg-surface-alt p-4 md:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-ink">Mapa de Assentos</p>
                    <Badge tone="info" className="font-mono text-[10px]">
                      Sel.: {assento}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[10px] text-ink-muted">Filas 1-2: Executiva · Filas 3-8: Econômica</p>

                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {SEAT_ROWS.flatMap((row) =>
                      SEAT_COLS.map((col) => {
                        const code = `${row}${col}`;
                        const isOccupied = occupiedSeats.has(code);
                        const isSelected = assento === code;
                        const isExec = row <= 2;
                        return (
                          <button
                            key={code}
                            type="button"
                            disabled={isOccupied}
                            onClick={() => {
                              setAssento(code);
                              setClasse(isExec ? "executiva" : "economica");
                            }}
                            className={`rounded-lg py-1.5 font-mono text-[10px] font-bold transition ${
                              isOccupied
                                ? "cursor-not-allowed bg-slate-200 text-slate-400 line-through dark:bg-slate-800 dark:text-slate-600"
                                : isSelected
                                  ? "bg-sky-600 text-white shadow-sm"
                                  : isExec
                                    ? "cursor-pointer border border-amber-400/60 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
                                    : "cursor-pointer border border-border bg-surface text-ink hover:border-sky-500"
                            }`}
                          >
                            {code}
                          </button>
                        );
                      }),
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  <div className="flex justify-between text-xs text-ink-muted">
                    <span>Tarifa ({classe}):</span>
                    <span>{precoBase.toLocaleString()} FCFA</span>
                  </div>
                  {extraBagagem > 0 && (
                    <div className="flex justify-between text-xs text-ink-muted">
                      <span>Excesso bagagem ({bagagemKg - 20}kg):</span>
                      <span>+{extraBagagem.toLocaleString()} FCFA</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-ink">
                    <span>Total:</span>
                    <span className="font-mono text-sky-700 dark:text-sky-400">{precoTotal.toLocaleString()} FCFA</span>
                  </div>
                  <Button type="submit" loading={submitting} className="mt-1 w-full bg-sky-600 hover:bg-sky-700">
                    Confirmar e Emitir QR
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
