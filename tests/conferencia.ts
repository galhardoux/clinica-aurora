/**
 * Segunda conta, feita de propósito sem nada de `src/lib`: se os cálculos do
 * app mudarem por engano, os dois lados deixam de bater.
 * Tudo em centavos inteiros e com as datas lidas como texto.
 */
import { base } from "./apoio.ts";

export const HOJE = base.hoje;
export const MESES = ["2026-10", "2026-11", "2026-12"] as const;
export type Pagos = ReadonlySet<string>;
export const NINGUEM: Pagos = new Set();

const centavos = (v: number) => Math.round(v * 100);
const soma = (l: { valor: number }[]) =>
  l.reduce((t, c) => t + centavos(c.valor), 0);

/** Dias desde 01/10/2026, contados na mão. */
const ANTES_DO_MES: Record<string, number> = { "10": 0, "11": 31, "12": 61 };
const dia = (data: string) =>
  ANTES_DO_MES[data.slice(5, 7)] + Number(data.slice(8));
export const diasEmAberto = (data: string) => dia(HOJE) - dia(data);

const entrou = (c: (typeof base.consultas)[number], pagos: Pagos) =>
  c.status === "realizada" && (c.pago || pagos.has(c.id));

export const devidos = (pagos: Pagos = NINGUEM) =>
  base.consultas.filter(
    (c) =>
      c.status === "realizada" && c.valor > 0 && !c.pago && !pagos.has(c.id),
  );

export function doMes(mes: string, pagos: Pagos = NINGUEM, ateODia = 31) {
  const limite = mes === HOJE.slice(0, 7) ? Number(HOJE.slice(8)) : ateODia;
  const periodo = base.consultas.filter(
    (c) => c.data.startsWith(mes) && Number(c.data.slice(8)) <= limite,
  );
  const faturadas = periodo.filter((c) => entrou(c, pagos));
  const comValor = faturadas.filter((c) => c.valor > 0);
  const canais = [...new Set(base.consultas.map((c) => c.origem))];
  return {
    faturamento: soma(faturadas),
    realizados: periodo.filter((c) => c.status === "realizada").length,
    faltas: periodo.filter((c) => c.status === "faltou").length,
    cancelamentos: periodo.filter((c) => c.status === "cancelada").length,
    valorMedio: soma(comValor) / comValor.length,
    porCanal: Object.fromEntries(
      canais.map((o) => [o, soma(faturadas.filter((c) => c.origem === o))]),
    ) as Record<string, number>,
  };
}

/** Com o que a tela compara: mesmos dias em dezembro, mês inteiro em novembro. */
export const anteriorDe = (mes: string, pagos: Pagos = NINGUEM) =>
  mes === "2026-12"
    ? doMes("2026-11", pagos, Number(HOJE.slice(8)))
    : mes === "2026-11"
      ? doMes("2026-10", pagos)
      : null;

export function projecaoDeDezembro(pagos: Pagos = NINGUEM) {
  const fechados = base.consultas.filter((c) => c.data < "2026-12-01");
  const agendadas = base.consultas.filter(
    (c) => c.data.startsWith("2026-12") && c.status === "agendada",
  );
  const taxa = soma(fechados.filter((c) => entrou(c, pagos))) / soma(fechados);
  return doMes("2026-12", pagos).faturamento + soma(agendadas) * taxa;
}

export function resumoDaDivida(pagos: Pagos = NINGUEM) {
  const itens = devidos(pagos);
  const pessoas = (l: typeof itens) => new Set(l.map((c) => c.paciente)).size;
  const temConsulta = new Set(
    base.consultas
      .filter((c) => c.status === "agendada" && c.data >= HOJE)
      .map((c) => c.paciente),
  );
  const comConsulta = itens.filter((c) => temConsulta.has(c.paciente));
  const antigos = itens.filter((c) => diasEmAberto(c.data) > 30);
  return {
    total: soma(itens),
    atendimentos: itens.length,
    pacientes: pessoas(itens),
    comConsulta: {
      total: soma(comConsulta),
      atendimentos: comConsulta.length,
      pacientes: pessoas(comConsulta),
    },
    antigos: {
      total: soma(antigos),
      atendimentos: antigos.length,
      pacientes: pessoas(antigos),
    },
    porPaciente: new Map(
      [...new Set(itens.map((c) => c.paciente))].map((p) => [
        p,
        soma(itens.filter((c) => c.paciente === p)),
      ]),
    ),
  };
}

const milhares = (n: string) => n.replace(/\B(?=(\d{3})+$)/g, ".");

/** 6410700 → "R$ 64.107" · 109650 → "R$ 1.096,50" */
export function reais(c: number): string {
  const [i, f] = (Math.round(c) / 100).toFixed(2).split(".");
  return `R$ ${milhares(i)}${f === "00" ? "" : `,${f}`}`;
}

/** 6410700 → "64,1 mil" · 60800 → "608" */
export function mil(c: number): string {
  if (Math.abs(c) < 100_000) return String(Math.round(c / 100));
  const d = Math.round(c / 10_000);
  return `${milhares(String(Math.trunc(d / 10)))}${d % 10 ? `,${d % 10}` : ""} mil`;
}

export const reaisCurto = (c: number) =>
  c < 100_000 ? reais(c) : `R$ ${mil(c)}`;

export function pontos(atual: number, antes: number): string {
  const p = Math.abs(atual / antes - 1) * 100;
  const n = p >= 10 ? Math.round(p) : Math.round(p * 10) / 10;
  return `${String(n).replace(".", ",")}%`;
}
