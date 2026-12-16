/** O que a Helena registra na tela. Cada ação devolve um novo estado: desfazer é voltar ao anterior. */
import { dinheiro, listar, nomeDoMes } from "./formato.ts";
import { somar } from "./metricas.ts";
import {
  descreverPartes,
  FORMAS,
  MAXIMO_DE_PARCELAS,
  type Parte,
} from "./pagamento.ts";
import type { FormaUsada, Pagamentos } from "./receber.ts";
import type { Consulta, FormaPagamento } from "./tipos.ts";

export type Situacao = "contatado" | "pessoal";
/** data em AAAA-MM-DD */
export type Evento = { data: string; texto: string };

export type Registros = {
  pagamentos: Pagamentos;
  /** paciente → último passo da cobrança */
  situacoes: Record<string, Situacao>;
  /** paciente → o que já foi feito, do mais recente para o mais antigo */
  historico: Record<string, Evento[]>;
};

/** O estado novo e o aviso que confirma a ação. */
export type Acao = { registros: Registros; aviso: string };

export const SEM_REGISTROS: Registros = {
  pagamentos: {},
  situacoes: {},
  historico: {},
};

const anotar = (r: Registros, paciente: string, evento: Evento) => ({
  ...r.historico,
  [paciente]: [evento, ...(r.historico[paciente] ?? [])],
});

export function registrarPagamento(
  r: Registros,
  itens: Consulta[],
  partes: Parte[],
  data: string,
): Acao {
  const valor = dinheiro(somar(itens));
  const meses = listar([...new Set(itens.map((i) => nomeDoMes(i.data)))]);
  const formas = partes.map(({ forma, parcelas }): FormaUsada => ({
    forma,
    parcelas,
  }));
  const parcelado = formas.some((f) => f.parcelas > 1);
  return {
    registros: {
      ...r,
      pagamentos: {
        ...r.pagamentos,
        ...Object.fromEntries(itens.map((i) => [i.id, formas])),
      },
      historico: anotar(r, itens[0].paciente, {
        data,
        texto: `Pagamento de ${valor} registrado (${descreverPartes(partes)})`,
      }),
    },
    aviso: parcelado
      ? `${valor} registrados. O total entra no faturamento de ${meses}.`
      : `${valor} recebidos. Entram no faturamento de ${meses}.`,
  };
}

export const marcarContatado = (
  r: Registros,
  paciente: string,
  data: string,
): Acao => ({
  registros: {
    ...r,
    situacoes: { ...r.situacoes, [paciente]: "contatado" },
    historico: anotar(r, paciente, {
      data,
      texto: "Cobrança aberta no WhatsApp",
    }),
  },
  aviso: `${paciente} marcado como contatado.`,
});

/** Entra na lista “Cobrar pessoalmente”, ou sai dela. */
export function alternarCobrancaPessoal(
  r: Registros,
  paciente: string,
  data: string,
): Acao {
  const { [paciente]: anterior, ...outras } = r.situacoes;
  const entrou = anterior !== "pessoal";
  return {
    registros: {
      ...r,
      situacoes: entrou ? { ...outras, [paciente]: "pessoal" } : outras,
      historico: anotar(r, paciente, {
        data,
        texto: entrou
          ? "Entrou na lista de cobrança pessoal"
          : "Saiu da lista de cobrança pessoal",
      }),
    },
    aviso: `${paciente} ${entrou ? "entrou na" : "saiu da"} lista “Cobrar pessoalmente”.`,
  };
}

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const ehListaDe = <T>(
  v: unknown,
  valido: (x: Record<string, unknown>) => boolean,
): v is T[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => ehObjeto(x) && valido(x));

const ehFormaUsada = ({ forma, parcelas }: Record<string, unknown>) =>
  FORMAS.includes(forma as FormaPagamento) &&
  Number.isInteger(parcelas) &&
  Number(parcelas) >= 1 &&
  Number(parcelas) <= MAXIMO_DE_PARCELAS;

const ehEvento = ({ data, texto }: Record<string, unknown>) =>
  typeof data === "string" && typeof texto === "string";

function manter<T>(v: unknown, valido: (x: unknown) => x is T) {
  const entradas = Object.entries(ehObjeto(v) ? v : {});
  return Object.fromEntries(
    entradas.filter((e): e is [string, T] => valido(e[1])),
  );
}

/** Lê o que estava salvo no navegador e ignora o que não reconhece. */
export function lerRegistros(texto: string | null): Registros {
  try {
    const salvo: unknown = JSON.parse(texto ?? "");
    if (!ehObjeto(salvo)) return SEM_REGISTROS;
    return {
      pagamentos: manter(salvo.pagamentos, (x) =>
        ehListaDe<FormaUsada>(x, ehFormaUsada),
      ),
      situacoes: manter(
        salvo.situacoes,
        (x): x is Situacao => x === "contatado" || x === "pessoal",
      ),
      historico: manter(salvo.historico, (x) => ehListaDe<Evento>(x, ehEvento)),
    };
  } catch {
    return SEM_REGISTROS;
  }
}
