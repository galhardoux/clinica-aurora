/** Espaço que não quebra linha: "R$ 56,4 mil" nunca se separa no fim da linha. */
const NBSP = " ";

const numero = (valor: number, minimo: number, maximo: number) =>
  valor.toLocaleString("pt-BR", {
    minimumFractionDigits: minimo,
    maximumFractionDigits: maximo,
  });

/** R$ 1.290 · R$ 10.956,50 (centavos só quando existem) */
export function dinheiro(valor: number): string {
  const arredondado = Math.round(valor * 100) / 100;
  const casas = Number.isInteger(arredondado) ? 0 : 2;
  return `R$${NBSP}${numero(arredondado, casas, 2)}`;
}

/** 56,4 mil · abaixo de mil, o valor inteiro. Para tabelas que já dizem "R$". */
export function emMil(valor: number): string {
  return Math.abs(valor) >= 1000
    ? `${numero(valor / 1000, 0, 1)}${NBSP}mil`
    : numero(valor, 0, 0);
}

/** R$ 56,4 mil · abaixo de mil, o valor exato */
export function dinheiroCurto(valor: number): string {
  return Math.abs(valor) >= 1000 ? `R$${NBSP}${emMil(valor)}` : dinheiro(valor);
}

/** 165.644 → 166.000. Projeção não tem precisão para mostrar centenas. */
export const emMilhares = (valor: number) =>
  valor < 1000 ? Math.round(valor) : Math.round(valor / 1000) * 1000;

/** 0,2123 → 21% · 0,0649 → 6,5%. Sem sinal: a direção vai na seta ou no texto. */
export function porcentagem(fracao: number): string {
  const pontos = Math.abs(fracao) * 100;
  return `${numero(pontos, 0, pontos >= 10 ? 0 : 1)}%`;
}

/** 2026-12-11 → 11/12 */
export function diaMes(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}

/** 2026-12-11 → 11/12/26 */
export const dataCurta = (data: string) =>
  `${diaMes(data)}/${data.slice(2, 4)}`;

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** 2026-12 ou 2026-12-11 → dezembro */
export function nomeDoMes(data: string): string {
  return MESES[Number(data.slice(5, 7)) - 1];
}

export const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

/** 2026-12-11 → sexta */
export function diaDaSemana(data: string): string {
  return new Date(`${data}T00:00:00Z`)
    .toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" })
    .replace("-feira", "");
}

/** 1 atendimento · 2 atendimentos */
export const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

/** a, b e c */
export const listar = (itens: string[]) =>
  itens.length < 2
    ? itens.join("")
    : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
