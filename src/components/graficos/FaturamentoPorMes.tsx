"use client";

import dynamic from "next/dynamic";
import { dinheiro, emMilhares } from "@/lib/formato";
import type { PaginaInicial } from "@/lib/paginaInicial";
import { Quadro } from "./Quadro";
import { TabelaParaLeitor } from "./TabelaParaLeitor";

const GraficoDeMeses = dynamic(() => import("./GraficoDeMeses"), {
  ssr: false,
});

export function FaturamentoPorMes({ itens, nota }: PaginaInicial["meses"]) {
  return (
    <Quadro titulo="Faturamento por mês (R$)">
      <div className="relative min-h-62 flex-1">
        <div className="absolute inset-0">
          <GraficoDeMeses itens={itens} />
        </div>
      </div>
      <TabelaParaLeitor
        legenda="Faturamento por mês, em reais"
        colunas={["Mês", "Já entrou", "Previsto pela agenda"]}
        linhas={itens.map(({ nome, realizado, previsto, corrente }) => [
          nome,
          dinheiro(realizado),
          corrente
            ? `cerca de ${dinheiro(emMilhares(previsto))}`
            : "mês fechado",
        ])}
      />
      {nota && <p className="text-support text-muted">{nota}</p>}
    </Quadro>
  );
}
