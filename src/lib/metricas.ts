import {
  intervaloComparavel,
  intervaloDoMes,
  mesDe,
  type Intervalo,
} from "./periodos.ts";
import type { Consulta } from "./tipos.ts";

export const somar = (consultas: Consulta[]) =>
  consultas.reduce((total, c) => total + c.valor, 0);

const noIntervalo = (consultas: Consulta[], { inicio, fim }: Intervalo) =>
  consultas.filter((c) => c.data >= inicio && c.data <= fim);

/** Regra oficial do desafio: só conta o que foi realizado E pago. */
export const entraNoFaturamento = (c: Consulta) =>
  c.status === "realizada" && c.pago;

export type Resumo = {
  faturamento: number;
  realizados: number;
  faltas: number;
  cancelamentos: number;
  /** Média dos procedimentos pagos. Avaliações e retornos a R$ 0 ficam fora. */
  valorMedio: number | null;
  porCanal: Record<string, number>;
};

export function resumir(consultas: Consulta[], intervalo: Intervalo): Resumo {
  const periodo = noIntervalo(consultas, intervalo);
  const faturadas = periodo.filter(entraNoFaturamento);
  const cobradas = faturadas.filter((c) => c.valor > 0);
  const contar = (status: Consulta["status"]) =>
    periodo.filter((c) => c.status === status).length;

  const porCanal: Record<string, number> = {};
  for (const c of faturadas) {
    porCanal[c.origem] = (porCanal[c.origem] ?? 0) + c.valor;
  }

  return {
    faturamento: somar(faturadas),
    realizados: contar("realizada"),
    faltas: contar("faltou"),
    cancelamentos: contar("cancelada"),
    valorMedio: cobradas.length ? somar(cobradas) / cobradas.length : null,
    porCanal,
  };
}

/** Variação relativa (0,21 = 21% acima). Nula quando não há base para comparar. */
export function variacao(atual: number, anterior: number): number | null {
  return anterior === 0 ? null : atual / anterior - 1;
}

export type Canal = {
  canal: string;
  valor: number;
  anterior: number | null;
  diferenca: number | null;
};

export type ResumoDoMes = {
  mes: string;
  intervalo: Intervalo;
  atual: Resumo;
  /** Nulo no primeiro mês com dados. */
  comparacao: { intervalo: Intervalo; resumo: Resumo } | null;
  /** Do maior para o menor faturamento. */
  canais: Canal[];
};

export function resumirMes(
  consultas: Consulta[],
  mes: string,
  hoje: string,
): ResumoDoMes {
  const intervalo = intervaloDoMes(mes, hoje);
  const atual = resumir(consultas, intervalo);

  const anterior = intervaloComparavel(mes, hoje);
  const temAnterior = noIntervalo(consultas, anterior).length > 0;
  const comparacao = temAnterior
    ? { intervalo: anterior, resumo: resumir(consultas, anterior) }
    : null;

  const nomes = new Set([
    ...Object.keys(atual.porCanal),
    ...Object.keys(comparacao?.resumo.porCanal ?? {}),
  ]);
  const canais = [...nomes]
    .map((canal): Canal => {
      const valor = atual.porCanal[canal] ?? 0;
      const antes = comparacao
        ? (comparacao.resumo.porCanal[canal] ?? 0)
        : null;
      return {
        canal,
        valor,
        anterior: antes,
        diferenca: antes === null ? null : valor - antes,
      };
    })
    .sort((a, b) => b.valor - a.valor);

  return { mes, intervalo, atual, comparacao, canais };
}

/**
 * Projeção do mês corrente: o que já entrou mais a parte da agenda que costuma
 * virar faturamento. A taxa vem dos meses fechados (valor faturado ÷ valor
 * marcado), então já desconta faltas, cancelamentos e quem não paga.
 */
export function projetarMes(
  consultas: Consulta[],
  hoje: string,
): { taxa: number; agendado: number; total: number } | null {
  const mes = mesDe(hoje);
  const fechados = consultas.filter((c) => mesDe(c.data) < mes);
  const marcado = somar(fechados);
  if (marcado === 0) return null;

  const taxa = somar(fechados.filter(entraNoFaturamento)) / marcado;
  const doMes = consultas.filter((c) => mesDe(c.data) === mes);
  const agendado = somar(doMes.filter((c) => c.status === "agendada"));
  const faturado = somar(doMes.filter(entraNoFaturamento));
  return { taxa, agendado, total: faturado + agendado * taxa };
}

/** Avaliações feitas sem nenhum procedimento pago marcado ou realizado depois. */
export function avaliacoesSemProximoPasso(consultas: Consulta[]) {
  const quando = (c: Consulta) => c.data + c.hora;
  const avaliacoes = consultas.filter(
    (a) =>
      a.procedimento === "Avaliação" &&
      a.status === "realizada" &&
      !consultas.some(
        (c) =>
          c.paciente === a.paciente &&
          quando(c) > quando(a) &&
          c.valor > 0 &&
          (c.status === "agendada" || c.status === "realizada"),
      ),
  );
  return {
    avaliacoes: avaliacoes.length,
    pacientes: new Set(avaliacoes.map((a) => a.paciente)).size,
  };
}
