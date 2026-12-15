"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  montarAReceber,
  type Filtro,
  type PacienteNaFila,
} from "@/lib/aReceber";
import { base } from "@/lib/dados";
import {
  mudarSituacao,
  registrarPagamento,
  SEM_REGISTROS,
  type Registros,
} from "@/lib/registros";
import { Aviso } from "./Aviso";
import { Fila } from "./Fila";
import { IdadeDaDivida } from "./IdadeDaDivida";
import { Numeros } from "./Kpis";
import { PainelDaPaciente } from "./PainelDaPaciente";
import { salvarRegistros, useRegistros } from "./useRegistros";

const agora = () =>
  new Date()
    .toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    .replace(":", "h");

const focarPaciente = () =>
  document.getElementById("paciente")?.focus({ preventScroll: true });

/** A última ação, com o que é preciso para voltar atrás. */
type Acao = { texto: string; antes?: Registros; depois?: Registros };

export function AReceber() {
  const { registros } = useRegistros();
  const [filtro, setFiltro] = useState<Filtro>("consulta");
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [acao, setAcao] = useState<Acao | null>(null);
  const painel = useRef<HTMLDivElement>(null);

  // O Next guarda a tela ao trocar de rota. Quem volta começa de novo pela
  // paciente com a consulta mais próxima.
  useLayoutEffect(
    () => () => {
      setFiltro("consulta");
      setEscolhida(null);
    },
    [],
  );

  const visao = montarAReceber(base.consultas, base.hoje, registros);
  const fila = visao.filas[filtro];
  // Uma ação pode tirar a paciente do filtro. O painel continua nela, para
  // ninguém cobrar a próxima da fila por engano.
  const paciente: PacienteNaFila | undefined =
    visao.filas.todos.find((p) => p.paciente === escolhida) ?? fila[0];
  const temRegistros = Object.keys(registros.historico).length > 0;

  function aplicar(novo: { registros: Registros; aviso: string }) {
    setEscolhida(paciente?.paciente ?? null);
    salvarRegistros(novo.registros);
    setAcao({ texto: novo.aviso, antes: registros, depois: novo.registros });
  }

  // Se outra aba registrou algo depois, desfazer apagaria esse registro.
  const anterior = acao?.depois === registros ? acao.antes : undefined;
  function desfazer(antes: Registros) {
    flushSync(() => {
      salvarRegistros(antes);
      setAcao({ texto: "Ação desfeita." });
    });
    focarPaciente();
  }

  function voltarAosOriginais() {
    flushSync(() => {
      aplicar({ registros: SEM_REGISTROS, aviso: "Dados originais de volta." });
      setFiltro("consulta");
      setEscolhida(null);
    });
    focarPaciente();
  }

  function escolher(nome: string) {
    flushSync(() => setEscolhida(nome));
    focarPaciente();
    if (window.matchMedia("(width < 64rem)").matches) {
      painel.current?.scrollIntoView({ block: "start" });
    }
  }

  return (
    <main className="mx-auto max-w-[1440px] px-5 pt-8 pb-28 md:px-20">
      <h1 className="max-w-[26ch] font-heading text-[32px] leading-[1.15] font-bold tracking-tight text-balance md:text-5xl">
        {visao.titulo}
      </h1>
      <p className="mt-4 mb-8 max-w-[68ch] text-lg leading-relaxed text-pretty">
        {visao.texto}
      </p>

      <Numeros kpis={visao.numeros} />
      {visao.temEmAberto && (
        <div className="mt-8">
          <IdadeDaDivida idade={visao.idade} />
        </div>
      )}

      <h2 className="mt-12 font-heading text-2xl font-bold tracking-tight">
        Quem cobrar
      </h2>
      <div
        role="group"
        aria-label="Filtrar pacientes"
        className="mt-4 grid grid-cols-2 rounded-xl border border-line-strong p-1 md:inline-flex"
      >
        {visao.filtros.map((f) => (
          <button
            key={f.filtro}
            type="button"
            aria-pressed={f.filtro === filtro}
            onClick={() => {
              setFiltro(f.filtro);
              setEscolhida(null);
            }}
            className="min-h-11 rounded-lg px-2 text-sm text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-ink sm:px-4"
          >
            {f.rotulo} ({f.quantidade})
          </button>
        ))}
      </div>

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Fila
          key={filtro}
          pacientes={fila}
          selecionada={paciente?.paciente}
          vazio={visao.vazio[filtro]}
          aoEscolher={escolher}
        />
        {paciente && (
          <div ref={painel} className="scroll-mt-4">
            <PainelDaPaciente
              key={paciente.paciente}
              paciente={paciente}
              historico={registros.historico[paciente.paciente] ?? []}
              aoReceber={(itens, forma) =>
                aplicar(registrarPagamento(registros, itens, forma, agora()))
              }
              aoMudarSituacao={(situacao) =>
                aplicar(
                  mudarSituacao(
                    registros,
                    paciente.paciente,
                    situacao,
                    agora(),
                  ),
                )
              }
            />
          </div>
        )}
      </div>

      {temRegistros && (
        <p className="mt-10 text-sm text-muted">
          O que você registra fica salvo só neste navegador.{" "}
          <button
            type="button"
            onClick={voltarAosOriginais}
            className="min-h-11 font-semibold text-primary underline underline-offset-4"
          >
            Voltar aos dados originais
          </button>
        </p>
      )}

      <Aviso
        texto={acao?.texto ?? ""}
        aoDesfazer={anterior && (() => desfazer(anterior))}
        aoFechar={() => {
          setAcao(null);
          focarPaciente();
        }}
      />
    </main>
  );
}
