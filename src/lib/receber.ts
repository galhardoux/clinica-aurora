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

/**
 * A ordem de cobrança, igual em todas as listas: primeiro quem tem consulta, da
 * mais próxima à mais distante; depois quem deve há mais tempo. No empate, quem
 * deve mais.
 */
export function porUrgencia(a: PacienteEmAberto, b: PacienteEmAberto): number {
  if (a.proximaConsulta && b.proximaConsulta) {
    return (
      porDataEHora(a.proximaConsulta, b.proximaConsulta) || b.total - a.total
    );
  }
  if (a.proximaConsulta) return -1;
  if (b.proximaConsulta) return 1;
  return b.maiorAtraso - a.maiorAtraso || b.total - a.total;
}

export const temConsultaMarcada = (p: PacienteEmAberto) =>
  p.proximaConsulta !== null;

/** Tem ao menos um atendimento em aberto há mais de 30 dias. */
export const deveHaMaisDe30Dias = (p: PacienteEmAberto) => p.maiorAtraso > 30;

export type FormaUsada = { forma: FormaPagamento; parcelas: number };

/** id do atendimento → formas usadas no pagamento. Mais de uma quando foi combinado. */
export type Pagamentos = Record<string, FormaUsada[]>;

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
    estaEmAberto(c) && pagamentos[c.id] ? { ...c, pago: true } : c,
  );
}
