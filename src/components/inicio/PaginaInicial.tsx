"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { botao, NUMERO } from "@/components/comum/estilos";
import { Icone } from "@/components/comum/Icone";
import { Indicador, Indicadores } from "@/components/comum/Indicadores";
import { useRegistros } from "@/components/comum/useRegistros";
import { FaturamentoPorCanal } from "@/components/graficos/FaturamentoPorCanal";
import { FaturamentoPorMes } from "@/components/graficos/FaturamentoPorMes";
import { base } from "@/lib/dados";
import { mesesComDados, montarPaginaInicial } from "@/lib/paginaInicial";
import { mesDe } from "@/lib/periodos";
import { CartaoDeAtencao } from "./CartaoDeAtencao";
import { Saudacao } from "./Saudacao";
import { SeletorDeMes } from "./SeletorDeMes";
import { VariacaoDoIndicador } from "./Variacao";

const SECAO = "mt-6 border-t border-line-strong pt-6";
const TITULO = "mb-1.5 font-heading text-xl leading-[1.4] font-semibold";

const MESES = mesesComDados(base.consultas, base.hoje);

/** Como está o mês, em 1 minuto: diagnóstico, números, o que mudou e o que fazer. */
export function PaginaInicial() {
  const { consultas } = useRegistros();
  const [mes, setMes] = useState(mesDe(base.hoje));
  const visao = useMemo(
    () => montarPaginaInicial(consultas, base.hoje, mes),
    [consultas, mes],
  );
  const { aReceber, mudanca } = visao;

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_332px]">
        <div className="flex min-w-0 flex-col">
          <div className="mb-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="font-medium text-primary">
                <Saudacao />
              </p>
              <SeletorDeMes
                meses={MESES}
                selecionado={mes}
                aoEscolher={setMes}
              />
            </div>
            <h1 className="mb-2 font-heading text-2xl leading-[1.3] font-semibold text-balance sm:text-3xl sm:leading-[1.3]">
              {visao.titulo}
            </h1>
            {visao.contexto && <p className="mb-1.5">{visao.contexto}</p>}
            {visao.atencao && (
              <p>
                <strong className="font-semibold">Atenção:</strong>{" "}
                {visao.atencao}
              </p>
            )}
          </div>
          <Indicadores
            className="mt-auto"
            rodape={
              <p className="flex items-center gap-2 border-t border-line px-4 py-2 text-support text-muted">
                <Icone nome="informacao" />
                {visao.periodo}
              </p>
            }
          >
            {visao.indicadores.map((i) => (
              <Indicador key={i.rotulo} rotulo={i.rotulo} valor={i.valor}>
                <p>
                  {i.variacao && <VariacaoDoIndicador {...i.variacao} />}{" "}
                  {i.comparacao}
                </p>
                {i.nota && <p className="mt-0.5">{i.nota}</p>}
              </Indicador>
            ))}
          </Indicadores>
        </div>

        <section
          aria-labelledby="a-receber"
          className={`flex flex-col items-start gap-2 rounded-2xl border p-5 ${
            aReceber.pendente
              ? "border-warning-line bg-warning-soft"
              : "border-line bg-surface"
          }`}
        >
          <h2 id="a-receber" className="leading-[1.45] font-medium">
            A receber (todos os meses)
          </h2>
          <p className={NUMERO}>{aReceber.valor}</p>
          {aReceber.linhas.map((linha) => (
            <p key={linha} className="text-support text-muted">
              {linha}
            </p>
          ))}
          <div className="mt-auto pt-3">
            <Link
              href="/a-receber"
              className={aReceber.pendente ? botao.primario : botao.secundario}
            >
              Ver lista de cobrança
            </Link>
          </div>
        </section>
      </div>

      <section aria-labelledby="mudanca" className={SECAO}>
        <h2 id="mudanca" className={TITULO}>
          {mudanca.titulo}
        </h2>
        <p className="mb-3.5">{mudanca.texto}</p>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,648fr)_minmax(0,472fr)]">
          <FaturamentoPorCanal {...visao.canais} />
          <FaturamentoPorMes {...visao.meses} />
        </div>
      </section>

      <section aria-labelledby="outros-pontos" className={SECAO}>
        <h2 id="outros-pontos" className={TITULO}>
          Outros pontos de atenção
        </h2>
        <p className="mb-3.5">
          Consultas que não aconteceram e avaliações que ainda não viraram
          procedimento.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <CartaoDeAtencao
            {...visao.faltas}
            acao="Ver quem remarcar"
            modulo="Faltas e cancelamentos"
          />
          <CartaoDeAtencao
            {...visao.avaliacoes}
            acao="Ver avaliações"
            modulo="Avaliações"
          />
        </div>
      </section>
    </>
  );
}
