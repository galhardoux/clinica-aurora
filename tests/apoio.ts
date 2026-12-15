import { readFileSync } from "node:fs";
import type { Base, Consulta } from "../src/lib/tipos.ts";

export const base: Base = JSON.parse(
  readFileSync(new URL("../src/data/dados.json", import.meta.url), "utf8"),
);

let sequencia = 0;

/** Atendimento realizado, pago e de R$ 100, salvo o que o teste mudar. */
export function consulta(mudancas: Partial<Consulta> = {}): Consulta {
  return {
    id: `t${++sequencia}`,
    data: "2026-12-01",
    hora: "10:00",
    paciente: "Paciente A",
    procedimento: "Limpeza de pele",
    profissional: "Dra. Helena",
    valor: 100,
    status: "realizada",
    pago: true,
    forma_pagamento: "Pix",
    origem: "Instagram",
    ...mudancas,
  };
}

/** Troca o espaço que não quebra linha por um comum, para comparar textos. */
export function semNbsp<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor).replaceAll(" ", " "));
}
