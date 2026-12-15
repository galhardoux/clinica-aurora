"use client";

import Link from "next/link";
import { useState } from "react";
import { base } from "@/lib/dados";
import { mesDe } from "@/lib/periodos";
import { pacientesEmAberto } from "@/lib/receber";
import { mesesDisponiveis, montarVisaoGeral } from "@/lib/visaoGeral";
import { Canais } from "./Canais";
import { FaturamentoPorMes } from "./FaturamentoPorMes";
import { Kpis } from "./Kpis";
import { useRegistros } from "./useRegistros";

const { hoje } = base;
const periodos = mesesDisponiveis(base.consultas, hoje);

export function VisaoGeral() {
  const [mes, setMes] = useState(mesDe(hoje));
  const { consultas, registros } = useRegistros();
  const paraSegunda = pacientesEmAberto(consultas, hoje).filter(
    (p) => registros.situacoes[p.paciente] === "segunda",
  ).length;
  const visao = montarVisaoGeral(consultas, hoje, mes, paraSegunda);

  return (
    <main className="mx-auto max-w-[1440px] px-5 pt-8 pb-20 md:px-20">
      <div
        role="group"
        aria-label="Período"
        className="inline-flex max-w-full rounded-xl border border-line-strong p-1"
      >
        {periodos.map((p) => (
          <button
            key={p.mes}
            type="button"
            aria-pressed={p.mes === mes}
            onClick={() => setMes(p.mes)}
            className="min-h-11 rounded-lg px-2 text-sm min-[360px]:whitespace-nowrap text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-ink sm:px-4"
          >
            {p.rotulo}
          </button>
        ))}
      </div>

      <section className="mt-8 mb-10" aria-live="polite">
        <h1 className="max-w-[22ch] font-heading text-[32px] leading-[1.15] font-bold tracking-tight text-balance md:text-5xl">
          {visao.titulo}
        </h1>
        <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-pretty">
          {visao.texto.inicio}
          {visao.texto.destaque && <strong>{visao.texto.destaque}</strong>}
          {visao.texto.fim}
        </p>
        {visao.temEmAberto && (
          <Link
            href="/a-receber"
            className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-hover"
          >
            Ver quem cobrar
          </Link>
        )}
      </section>

      <Kpis legenda={visao.legendaDosKpis} kpis={visao.kpis} />

      <div className="mt-12 grid items-start gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
        <section aria-labelledby="porque">
          <p className="text-sm font-medium text-muted">Por quê</p>
          <h2
            id="porque"
            className="mt-1 font-heading text-2xl font-bold tracking-tight"
          >
            {visao.porque.titulo}
          </h2>
          <p className="mt-2 max-w-[68ch] leading-relaxed">
            {visao.porque.texto}
          </p>
          <div className="mt-7 grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Canais
              canais={visao.canais}
              canalEmDestaque={visao.canalEmDestaque}
              colunas={visao.colunas}
            />
            <FaturamentoPorMes meses={visao.meses} />
          </div>
        </section>

        <section aria-labelledby="o-que-fazer">
          <p className="text-sm font-medium text-muted">O que fazer</p>
          <h2
            id="o-que-fazer"
            className="mt-1 font-heading text-2xl font-bold tracking-tight"
          >
            Precisa da sua atenção
          </h2>
          <article className="mt-5 rounded-2xl border border-line-strong bg-surface p-6">
            <h3 className="text-lg font-semibold">
              Cobrar quem já foi atendido
            </h3>
            <p className="mt-1.5 leading-relaxed">{visao.cobranca}</p>
            {visao.temEmAberto && (
              <Link
                href="/a-receber"
                className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-primary px-4 font-semibold text-primary hover:bg-primary-soft"
              >
                Ver lista de cobrança
              </Link>
            )}
          </article>
          {visao.avaliacoes && (
            <article className="mt-6 px-6">
              <h3 className="font-semibold">Avaliações sem próximo passo</h3>
              <p className="mt-1 leading-relaxed text-muted">
                {visao.avaliacoes}
              </p>
            </article>
          )}
        </section>
      </div>
    </main>
  );
}
