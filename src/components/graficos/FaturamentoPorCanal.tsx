"use client";

import dynamic from "next/dynamic";
import { dinheiro } from "@/lib/formato";
import type { PaginaInicial } from "@/lib/paginaInicial";
import { Quadro } from "./Quadro";
import { TabelaParaLeitor } from "./TabelaParaLeitor";

// O gráfico só se desenha depois de medir o espaço, então não passa pelo servidor.
const GraficoDeCanais = dynamic(() => import("./GraficoDeCanais"), {
  ssr: false,
});

const Legenda = ({ cor, children }: { cor: string; children: string }) => (
  <span className="flex items-center gap-1.5">
    <span className={`size-3 rounded-sm ${cor}`} />
    {children}
  </span>
);

const DIRECAO = { alta: "alta de", queda: "queda de", igual: "igual," };

export function FaturamentoPorCanal({
  periodo,
  mesAtual,
  mesAnterior,
  itens,
}: PaginaInicial["canais"]) {
  return (
    <Quadro titulo="Faturamento por canal (R$)">
      <p className="-mt-1.5 text-support text-muted">{periodo}</p>
      <div className="@container flex flex-1 flex-col">
        <div
          aria-hidden="true"
          className="flex gap-4 py-1 text-sm leading-[1.6] font-medium"
        >
          <span className="w-25.5 @max-[26rem]:hidden">Canal</span>
          <span className="flex flex-1 flex-wrap gap-x-6">
            <Legenda cor="bg-chart-current forced-colors:bg-[Highlight]">
              {mesAtual}
            </Legenda>
            {mesAnterior && (
              <Legenda cor="bg-chart-previous forced-colors:bg-[GrayText]">
                {mesAnterior}
              </Legenda>
            )}
          </span>
          {mesAnterior && <span className="w-18">Variação</span>}
        </div>
        <div className="relative min-h-65 flex-1 @max-[26rem]:min-h-100">
          <div className="absolute inset-0">
            <GraficoDeCanais
              itens={itens}
              mesAtual={mesAtual}
              mesAnterior={mesAnterior}
            />
          </div>
        </div>
      </div>
      <TabelaParaLeitor
        legenda={`Faturamento por canal, em reais. ${periodo}.`}
        colunas={[
          "Canal",
          mesAtual,
          ...(mesAnterior ? [mesAnterior, "Variação"] : []),
        ]}
        linhas={itens.map(({ nome, atual, anterior, variacao }) => [
          nome,
          dinheiro(atual),
          ...(anterior === null
            ? []
            : [
                dinheiro(anterior),
                variacao
                  ? `${DIRECAO[variacao.direcao]} ${variacao.quanto}`
                  : "sem comparação",
              ]),
        ])}
      />
    </Quadro>
  );
}
