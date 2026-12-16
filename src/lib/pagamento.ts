/** Contas do pagamento combinado e parcelado. Tudo em centavos inteiros, para a soma sempre fechar. */
import { dinheiro } from "./formato.ts";
import type { FormaUsada } from "./receber.ts";
import type { FormaPagamento } from "./tipos.ts";

export const FORMAS: FormaPagamento[] = [
  "Pix",
  "Cartão de crédito",
  "Cartão de débito",
  "Dinheiro",
];

export const MAXIMO_DE_PARCELAS = 12;

export type Parte = FormaUsada & {
  centavos: number;
  /**
   * Quando o valor foi digitado: quanto maior, mais recente. Zero é valor
   * automático, que se ajusta sozinho ao que falta.
   */
  ordem: number;
};

const emReais = (centavos: number) => dinheiro(centavos / 100);

/** Divide o que falta entre as formas automáticas. A última fica com a sobra dos centavos. */
function dividir(partes: Parte[], total: number): Parte[] {
  const automaticas = partes.filter((p) => p.ordem === 0);
  const digitado = partes
    .filter((p) => p.ordem > 0)
    .reduce((soma, p) => soma + p.centavos, 0);
  const resto = Math.max(0, total - digitado);
  const cota = Math.floor(resto / (automaticas.length || 1));
  const ultima = automaticas.at(-1);
  return partes.map((p) => {
    if (p.ordem > 0) return p;
    const centavos =
      p === ultima ? resto - cota * (automaticas.length - 1) : cota;
    return { ...p, centavos };
  });
}

/** Inclui a forma, ou tira se ela já estava escolhida. */
export function alternarForma(
  partes: Parte[],
  forma: FormaPagamento,
  total: number,
): Parte[] {
  const novas = partes.some((p) => p.forma === forma)
    ? partes.filter((p) => p.forma !== forma)
    : [...partes, { forma, parcelas: 1, centavos: 0, ordem: 0 }];
  // Sempre sobra ao menos uma forma automática, para o total continuar fechando.
  const semAjuste = novas.every((p) => p.ordem > 0);
  return dividir(
    novas.map((p, i) =>
      novas.length === 1 || (semAjuste && i === novas.length - 1)
        ? { ...p, ordem: 0 }
        : p,
    ),
    total,
  );
}

/** "1.250,50" → 125050. Aceita ponto ou vírgula nos centavos. */
export function lerCentavos(texto: string): number {
  const usaPontoDecimal = !texto.includes(",") && /\.\d{1,2}$/.test(texto);
  const numero = usaPontoDecimal
    ? texto
    : texto.replaceAll(".", "").replace(",", ".");
  return Math.round((Number.parseFloat(numero) || 0) * 100);
}

/** Fixa o valor digitado e ajusta as outras formas. */
export function digitarValor(
  partes: Parte[],
  forma: FormaPagamento,
  centavos: number,
  total: number,
): Parte[] {
  const ordem = Math.max(0, ...partes.map((p) => p.ordem)) + 1;
  const novas = partes.map((p) =>
    p.forma === forma ? { ...p, centavos, ordem } : p,
  );
  if (novas.some((p) => p.ordem === 0)) return dividir(novas, total);

  // Todas digitadas: a mais antiga volta a se ajustar.
  const antiga = novas.reduce((a, b) => (b.ordem < a.ordem ? b : a));
  return dividir(
    novas.map((p) => (p === antiga ? { ...p, ordem: 0 } : p)),
    total,
  );
}

export const mudarParcelas = (
  partes: Parte[],
  forma: FormaPagamento,
  parcelas: number,
): Parte[] => partes.map((p) => (p.forma === forma ? { ...p, parcelas } : p));

/** Diz se dá para registrar e explica o que falta ou o que vai acontecer. */
export function conferir(
  partes: Parte[],
  total: number,
): { pronto: boolean; erro: boolean; texto: string } {
  const combinado = partes.length > 1;
  const sobra = partes.reduce((soma, p) => soma + p.centavos, 0) - total;
  if (sobra > 0) {
    return {
      pronto: false,
      erro: true,
      texto: `Os valores passam ${emReais(sobra)} do total de ${emReais(total)}.`,
    };
  }
  if (combinado && partes.some((p) => p.centavos === 0)) {
    return {
      pronto: false,
      erro: true,
      texto: "Informe um valor para cada forma.",
    };
  }

  const frases: string[] = [];
  if (combinado) {
    frases.push(
      `Total de ${emReais(total)}. Ao mudar um valor, ${
        partes.length > 2 ? "o restante" : "o outro"
      } se ajusta.`,
    );
  }
  for (const { centavos, parcelas } of partes) {
    const resto = centavos % parcelas;
    if (resto) {
      frases.push(
        `A 1ª parcela fica em ${emReais(
          Math.floor(centavos / parcelas) + resto,
        )} por causa dos centavos.`,
      );
    }
  }
  return {
    pronto: partes.length > 0 && sobra === 0,
    erro: false,
    texto: frases.join(" "),
  };
}

/** À vista, 2x de R$ 645, 3x de R$ 430… */
export const opcoesDeParcelas = (centavos: number) =>
  Array.from({ length: MAXIMO_DE_PARCELAS }, (_, i) => {
    const parcelas = i + 1;
    return {
      parcelas,
      rotulo:
        parcelas === 1
          ? "À vista"
          : `${parcelas}x de ${emReais(Math.floor(centavos / parcelas))}`,
    };
  });

/** Pix + Cartão de crédito em 3x */
export const descreverFormas = (formas: FormaUsada[]) =>
  formas
    .map(({ forma, parcelas }) =>
      parcelas > 1 ? `${forma} em ${parcelas}x` : forma,
    )
    .join(" + ");

/** Pix R$ 500 + Cartão de crédito R$ 790 em 3x. Com uma forma só, o valor já foi dito. */
export const descreverPartes = (partes: Parte[]) =>
  partes.length === 1
    ? descreverFormas(partes)
    : partes
        .map(
          ({ forma, parcelas, centavos }) =>
            `${forma} ${emReais(centavos)}${parcelas > 1 ? ` em ${parcelas}x` : ""}`,
        )
        .join(" + ");
