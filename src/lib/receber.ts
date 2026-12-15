import { somar } from "./metricas.ts";
import { diasEntre } from "./periodos.ts";
import type { Consulta, FormaPagamento } from "./tipos.ts";

/** Atendimento que já aconteceu, tem valor e não foi pago. */
export const estaEmAberto = (c: Consulta) =>
  c.status === "realizada" && !c.pago && c.valor > 0;

export type PacienteEmAberto = {
  paciente: string;
  /** Do atendimento mais antigo para o mais recente. */
  itens: Consulta[];
  total: number;
  maiorAtraso: number;
  proximaConsulta: Consulta | null;
};

const porDataEHora = (a: Consulta, b: Consulta) =>
  (a.data + a.hora).localeCompare(b.data + b.hora);

/** Uma linha por paciente, para ninguém receber mais de uma cobrança. */
export function pacientesEmAberto(
  consultas: Consulta[],
  hoje: string,
): PacienteEmAberto[] {
  const porPaciente = new Map<string, Consulta[]>();
  for (const c of consultas.filter(estaEmAberto)) {
    porPaciente.set(c.paciente, [...(porPaciente.get(c.paciente) ?? []), c]);
  }

  return [...porPaciente].map(([paciente, abertos]) => {
    const itens = abertos.sort(porDataEHora);
    const futuras = consultas
      .filter(
        (c) =>
          c.paciente === paciente && c.status === "agendada" && c.data >= hoje,
      )
      .sort(porDataEHora);
    return {
      paciente,
      itens,
      total: somar(itens),
      maiorAtraso: diasEntre(itens[0].data, hoje),
      proximaConsulta: futuras[0] ?? null,
    };
  });
}

/** Consulta mais próxima primeiro; no empate, quem deve mais. */
export function comConsultaMarcada(
  pacientes: PacienteEmAberto[],
): PacienteEmAberto[] {
  return pacientes
    .filter((p) => p.proximaConsulta !== null)
    .sort(
      (a, b) =>
        porDataEHora(a.proximaConsulta!, b.proximaConsulta!) ||
        b.total - a.total,
    );
}

/** Tem ao menos um atendimento em aberto há mais de 30 dias. */
export function comMaisDe30Dias(
  pacientes: PacienteEmAberto[],
): PacienteEmAberto[] {
  return pacientes
    .filter((p) => p.maiorAtraso > 30)
    .sort((a, b) => b.maiorAtraso - a.maiorAtraso || b.total - a.total);
}

const FAIXAS = [
  { rotulo: "0 a 15 dias", de: 0, ate: 15 },
  { rotulo: "16 a 30 dias", de: 16, ate: 30 },
  { rotulo: "31 a 60 dias", de: 31, ate: 60 },
  { rotulo: "Mais de 60 dias", de: 61, ate: Infinity },
];

export function idadeDaDivida(consultas: Consulta[], hoje: string) {
  const abertos = consultas.filter(estaEmAberto);
  return FAIXAS.map(({ rotulo, de, ate }) => {
    const itens = abertos.filter((c) => {
      const dias = diasEntre(c.data, hoje);
      return dias >= de && dias <= ate;
    });
    return { rotulo, atendimentos: itens.length, valor: somar(itens) };
  });
}

/** id do atendimento → forma de pagamento */
export type Pagamentos = Record<string, FormaPagamento>;

/**
 * Aplica os pagamentos registrados na tela sem alterar os dados originais.
 * Todas as métricas se recalculam a partir do resultado, e desfazer é só
 * tirar o pagamento da lista.
 */
export function aplicarPagamentos(
  consultas: Consulta[],
  pagamentos: Pagamentos,
): Consulta[] {
  return consultas.map((c) =>
    estaEmAberto(c) && pagamentos[c.id]
      ? { ...c, pago: true, forma_pagamento: pagamentos[c.id] }
      : c,
  );
}
