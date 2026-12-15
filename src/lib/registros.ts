/** O que a Helena registra na tela. Cada ação devolve um novo estado: desfazer é voltar ao anterior. */
import { dinheiro, listar, nomeDoMes } from "./formato.ts";
import { somar } from "./metricas.ts";
import type { Pagamentos } from "./receber.ts";
import type { Consulta, FormaPagamento } from "./tipos.ts";

export type Situacao = "contatado" | "segunda";
export type Evento = { hora: string; texto: string };

export type Registros = {
  pagamentos: Pagamentos;
  /** paciente → último passo da cobrança */
  situacoes: Record<string, Situacao>;
  /** paciente → o que já foi feito, do mais antigo para o mais recente */
  historico: Record<string, Evento[]>;
};

export const SEM_REGISTROS: Registros = {
  pagamentos: {},
  situacoes: {},
  historico: {},
};

export const FORMAS: FormaPagamento[] = [
  "Pix",
  "Cartão de crédito",
  "Cartão de débito",
  "Dinheiro",
];

const anotar = (r: Registros, paciente: string, evento: Evento) => ({
  ...r.historico,
  [paciente]: [...(r.historico[paciente] ?? []), evento],
});

export function registrarPagamento(
  r: Registros,
  itens: Consulta[],
  forma: FormaPagamento,
  hora: string,
): { registros: Registros; aviso: string } {
  const valor = dinheiro(somar(itens));
  const meses = [...new Set(itens.map((i) => nomeDoMes(i.data)))];
  return {
    registros: {
      ...r,
      pagamentos: {
        ...r.pagamentos,
        ...Object.fromEntries(itens.map((i) => [i.id, forma])),
      },
      historico: anotar(r, itens[0].paciente, {
        hora,
        texto: `Pagamento de ${valor} registrado (${forma})`,
      }),
    },
    aviso: `Pagamento de ${valor} registrado. Faturamento de ${listar(meses)} atualizado.`,
  };
}

const TEXTOS: Record<Situacao, string> = {
  contatado: "Mensagem de cobrança aberta no WhatsApp",
  segunda: "Ficou para a recepção cobrar na segunda",
};

export function mudarSituacao(
  r: Registros,
  paciente: string,
  situacao: Situacao,
  hora: string,
): { registros: Registros; aviso: string } {
  return {
    registros: {
      ...r,
      situacoes: { ...r.situacoes, [paciente]: situacao },
      historico: anotar(r, paciente, { hora, texto: TEXTOS[situacao] }),
    },
    aviso:
      situacao === "contatado"
        ? `${paciente}: status mudou para Contatado.`
        : `${paciente} ficou na lista da recepção para segunda.`,
  };
}

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const manter = <T>(v: unknown, valido: (x: unknown) => boolean) =>
  Object.fromEntries(
    Object.entries(ehObjeto(v) ? v : {}).filter(([, x]) => valido(x)),
  ) as Record<string, T>;

/** Lê o que estava salvo no navegador e ignora o que não reconhece. */
export function lerRegistros(texto: string | null): Registros {
  try {
    const salvo: unknown = JSON.parse(texto ?? "");
    if (!ehObjeto(salvo)) return SEM_REGISTROS;
    return {
      pagamentos: manter(salvo.pagamentos, (x) =>
        FORMAS.includes(x as FormaPagamento),
      ),
      situacoes: manter(
        salvo.situacoes,
        (x) => x === "contatado" || x === "segunda",
      ),
      historico: manter(
        salvo.historico,
        (x) =>
          Array.isArray(x) &&
          x.every(
            (e) =>
              ehObjeto(e) &&
              typeof e.hora === "string" &&
              typeof e.texto === "string",
          ),
      ),
    };
  } catch {
    return SEM_REGISTROS;
  }
}
