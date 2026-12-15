const numero = (valor: number, minimo: number, maximo: number) =>
  valor.toLocaleString("pt-BR", {
    minimumFractionDigits: minimo,
    maximumFractionDigits: maximo,
  });

/** R$ 1.290 · R$ 10.956,50 (centavos só quando existem) */
export function dinheiro(valor: number): string {
  const arredondado = Math.round(valor * 100) / 100;
  return `R$ ${numero(arredondado, Number.isInteger(arredondado) ? 0 : 2, 2)}`;
}

/** R$ 56,4 mil · abaixo de mil, o valor inteiro */
export function dinheiroCurto(valor: number): string {
  return Math.abs(valor) >= 1000
    ? `R$ ${numero(valor / 1000, 0, 1)} mil`
    : dinheiro(valor);
}

/** 0,2123 → 21% · 0,0649 → 6,5%. Sem sinal: a direção vai na seta ou no texto. */
export function porcentagem(fracao: number): string {
  const pontos = Math.abs(fracao) * 100;
  return `${numero(pontos, 0, pontos >= 10 ? 0 : 1)}%`;
}

/** 2026-12-11 → 11/12 */
export function diaMes(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}
