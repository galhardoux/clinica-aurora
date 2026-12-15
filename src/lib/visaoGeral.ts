/** Transforma as métricas nos textos e números que a Visão geral mostra. */
import {
  diaMes,
  dinheiro,
  dinheiroCurto,
  listar,
  maiuscula,
  nomeDoMes,
  plural,
  porcentagem,
} from "./formato.ts";
import {
  avaliacoesSemProximoPasso,
  projetarMes,
  resumirMes,
  somar,
  variacao,
  type Canal,
  type ResumoDoMes,
} from "./metricas.ts";
import { diasEntre, mesAnterior, mesDe } from "./periodos.ts";
import {
  comConsultaMarcada,
  estaEmAberto,
  pacientesEmAberto,
} from "./receber.ts";
import type { Consulta } from "./tipos.ts";

export type Tendencia = {
  direcao: "alta" | "queda" | "igual";
  /** 21% */
  quanto: string;
  /** vs. novembro (R$ 46,5 mil) */
  base: string;
};

export type Kpi = {
  rotulo: string;
  valor: string;
  tendencia: Tendencia | null;
  /** Aparece no lugar da tendência quando não há o que comparar. */
  detalhe?: string;
  apoio: string;
  destaque?: boolean;
  /** Dinheiro que entrou: aparece em verde. */
  positivo?: boolean;
};

export type VisaoGeral = {
  titulo: string;
  texto: { inicio: string; destaque: string; fim: string };
  temEmAberto: boolean;
  legendaDosKpis: string;
  kpis: Kpi[];
  porque: { titulo: string; texto: string };
  canais: Canal[];
  canalEmDestaque: string;
  colunas: { valor: string; comparacao: string | null };
  meses: {
    mes: string;
    nome: string;
    realizado: number;
    projecao: number | null;
    selecionado: boolean;
  }[];
  cobranca: string;
  avaliacoes: string | null;
};

/** Meses com dados, do corrente para o mais antigo. */
export function mesesDisponiveis(consultas: Consulta[], hoje: string) {
  const meses = new Set(
    consultas.filter((c) => c.data <= hoje).map((c) => mesDe(c.data)),
  );
  return [...meses]
    .sort()
    .reverse()
    .map((mes) => ({
      mes,
      rotulo:
        maiuscula(nomeDoMes(mes)) + (mes === mesDe(hoje) ? " (até hoje)" : ""),
    }));
}

function tendencia(
  atual: number | null,
  anterior: number | null | undefined,
  mesComparado: string,
  formatar: (valor: number) => string,
): Tendencia | null {
  if (atual === null || anterior === null || anterior === undefined) return null;
  const v = variacao(atual, anterior);
  if (v === null) return null;
  return {
    direcao: v > 0 ? "alta" : v < 0 ? "queda" : "igual",
    quanto: porcentagem(v),
    base: `vs. ${mesComparado} (${formatar(anterior)})`,
  };
}

/** Canal que mais puxou o resultado na direção pedida. */
function canalQueMaisMudou(canais: Canal[], direcao: "alta" | "queda"): Canal {
  const peso = (c: Canal) => (c.diferenca ?? 0) * (direcao === "alta" ? 1 : -1);
  return canais.reduce((maior, c) => (peso(c) > peso(maior) ? c : maior));
}

const inteiro = (valor: number) => dinheiro(Math.round(valor));

export function montarVisaoGeral(
  consultas: Consulta[],
  hoje: string,
  mes: string,
  /** Pacientes que a Helena já deixou para a recepção cobrar. */
  paraSegunda = 0,
): VisaoGeral {
  const resumo = resumirMes(consultas, mes, hoje);
  const { atual, comparacao, canais, intervalo } = resumo;
  const antes = comparacao?.resumo;
  const nome = nomeDoMes(mes);
  const anterior = nomeDoMes(mesAnterior(mes));
  const emAndamento = intervalo.parcial;

  const abertos = consultas.filter(estaEmAberto);
  const pacientes = pacientesEmAberto(consultas, hoje);
  const projecao = projetarMes(consultas, hoje);
  const disponiveis = mesesDisponiveis(consultas, hoje).reverse();

  const v = antes ? variacao(atual.faturamento, antes.faturamento) : null;
  const direcao = v !== null && v < 0 ? "queda" : "alta";
  const posicao = direcao === "alta" ? "acima" : "abaixo";
  const puxou = canais.length ? canalQueMaisMudou(canais, direcao) : null;

  const meses = disponiveis.map((d) => ({
    mes: d.mes,
    nome: maiuscula(nomeDoMes(d.mes)),
    realizado: resumirMes(consultas, d.mes, hoje).atual.faturamento,
    projecao: d.mes === mesDe(hoje) ? (projecao?.total ?? null) : null,
    selecionado: d.mes === mes,
  }));

  return {
    ...diagnostico(),
    temEmAberto: abertos.length > 0,
    legendaDosKpis: emAndamento
      ? `Números do período, dias 1 a ${Number(hoje.slice(8))} de cada mês`
      : `Números de ${nome}, mês inteiro`,
    kpis: kpis(),
    porque: porque(),
    canais,
    canalEmDestaque: (comparacao ? puxou?.canal : canais[0]?.canal) ?? "",
    colunas: {
      valor: emAndamento
        ? `1 a ${diaMes(intervalo.fim)}`
        : maiuscula(nome),
      comparacao: !comparacao
        ? null
        : emAndamento
          ? `vs. 1 a ${diaMes(comparacao.intervalo.fim)}`
          : `vs. ${anterior}`,
    },
    meses,
    cobranca: cobranca(),
    avaliacoes: avaliacoes(),
  };

  function diagnostico(): Pick<VisaoGeral, "titulo" | "texto"> {
    const faturou = `${maiuscula(nome)} faturou ${dinheiroCurto(atual.faturamento)}`;

    if (v === null) {
      return {
        titulo: `${faturou}${emAndamento ? " até aqui" : ""}.`,
        texto: {
          inicio: "É o primeiro mês com dados, por isso não há comparação.",
          destaque: "",
          fim: "",
        },
      };
    }

    if (!emAndamento) {
      const menosGente = atual.realizados < antes!.realizados;
      const precoCaiu = (atual.valorMedio ?? 0) < (antes!.valorMedio ?? 0);
      const volumes = `${atual.realizados} contra ${antes!.realizados}`;
      return {
        titulo: `${faturou}, ${porcentagem(v)} ${posicao} de ${anterior}.`,
        texto: {
          inicio:
            direcao === "queda" && menosGente && !precoCaiu
              ? `Foram menos atendimentos, não preços menores: ${volumes}. `
              : `Atendimentos realizados: ${volumes}. `,
          destaque: `A maior ${direcao} veio de ${puxou!.canal}.`,
          fim: "",
        },
      };
    }

    const aberto = somar(abertos);
    const seriaOMelhor =
      projecao !== null &&
      meses.every((m) => m.mes === mes || m.realizado < projecao.total);
    const previsao = projecao
      ? `Pela agenda, ${nome} deve faturar aproximadamente ${dinheiroCurto(
          Math.round(projecao.total / 1000) * 1000,
        )}${seriaOMelhor ? " e pode ser o melhor mês do trimestre" : ""}. `
      : "";
    return {
      titulo: `${maiuscula(nome)} está ${porcentagem(v)} ${posicao} de ${anterior} até aqui.`,
      texto: aberto
        ? {
            inicio: previsao,
            destaque: `Mas tem ${dinheiroCurto(aberto)}`,
            fim: " de atendimentos que já aconteceram e não foram pagos.",
          }
        : {
            inicio: `${previsao}E todos os atendimentos já realizados estão pagos.`,
            destaque: "",
            fim: "",
          },
    };
  }

  function kpis(): Kpi[] {
    const semBase = comparacao ? undefined : "Primeiro mês com dados";
    const doMes = abertos.filter((c) => mesDe(c.data) === mes);
    const antigos = abertos.filter((c) => diasEntre(c.data, hoje) > 30).length;

    return [
      {
        rotulo: emAndamento
          ? `Faturamento até ${diaMes(hoje)}`
          : `Faturamento de ${nome}`,
        valor: dinheiroCurto(atual.faturamento),
        tendencia: tendencia(
          atual.faturamento,
          antes?.faturamento,
          anterior,
          dinheiroCurto,
        ),
        detalhe: semBase,
        apoio: emAndamento ? doisMesesAntes() : "Mês inteiro",
      },
      {
        rotulo: "Atendimentos realizados",
        valor: String(atual.realizados),
        tendencia: tendencia(
          atual.realizados,
          antes?.realizados,
          anterior,
          String,
        ),
        detalhe: semBase,
        apoio: `${plural(atual.faltas, "falta", "faltas")} e ${plural(
          atual.cancelamentos,
          "cancelamento",
          "cancelamentos",
        )}`,
      },
      {
        rotulo: "Valor médio por procedimento",
        valor: atual.valorMedio === null ? "Sem dados" : inteiro(atual.valorMedio),
        tendencia: tendencia(
          atual.valorMedio,
          antes?.valorMedio,
          anterior,
          inteiro,
        ),
        detalhe: semBase,
        apoio: "Procedimentos pagos, sem avaliações",
      },
      emAndamento
        ? {
            rotulo: "A receber, de todos os meses",
            valor: dinheiroCurto(somar(abertos)),
            tendencia: null,
            detalhe: `${plural(abertos.length, "atendimento", "atendimentos")} de ${plural(
              pacientes.length,
              "paciente",
              "pacientes",
            )}`,
            apoio: `${plural(antigos, "atendimento", "atendimentos")} há mais de 30 dias`,
            destaque: abertos.length > 0,
          }
        : {
            rotulo: `Ficou em aberto de ${nome}`,
            valor: dinheiroCurto(somar(doMes)),
            tendencia: null,
            detalhe: plural(doMes.length, "atendimento", "atendimentos"),
            apoio: "Fora do faturamento até ser recebido",
            destaque: doMes.length > 0,
          },
    ];
  }

  /** Dezembro está acima de novembro, mas abaixo de outubro: a tela diz os dois. */
  function doisMesesAntes(): string {
    const outro = mesAnterior(mesAnterior(mes));
    if (!disponiveis.some((d) => d.mes === outro)) return "Só o que já foi pago";
    const valor = resumirMes(
      consultas,
      outro,
      `${outro}-${hoje.slice(8)}`,
    ).atual.faturamento;
    return `${maiuscula(nomeDoMes(outro))} no mesmo período: ${dinheiroCurto(valor)}`;
  }

  function porque(): VisaoGeral["porque"] {
    if (!comparacao || !puxou) {
      const [a, b] = canais;
      return {
        titulo: "De onde veio o faturamento",
        texto: b
          ? `${a.canal} e ${b.canal} trouxeram ${porcentagem(
              (a.valor + b.valor) / atual.faturamento,
            )} do faturamento de ${nome}.`
          : "",
      };
    }

    if (!emAndamento) {
      return {
        titulo: `O que aconteceu em ${nome}`,
        texto: `${puxou.canal} trouxe ${dinheiroCurto(puxou.valor)}, contra ${dinheiroCurto(
          puxou.anterior!,
        )} em ${anterior}.${outrosCanais(resumo, puxou, direcao)}`,
      };
    }

    const mesFechado = resumirMes(consultas, mesAnterior(mes), hoje);
    const doCanal = mesFechado.canais.find((c) => c.canal === puxou.canal);
    const tinhaCaido =
      direcao === "alta" && doCanal?.diferenca && doCanal.diferenca < 0
        ? ` Em ${anterior}, esse canal tinha caído ${dinheiroCurto(
            -doCanal.diferenca,
          )} em relação a ${nomeDoMes(mesAnterior(mesAnterior(mes)))}.`
        : "";
    return {
      titulo: `O que mudou em relação a ${anterior}`,
      texto: `A ${direcao} veio principalmente de ${puxou.canal}: ${dinheiroCurto(
        puxou.valor,
      )} até ${diaMes(hoje)}, contra ${dinheiroCurto(
        puxou.anterior!,
      )} nos mesmos dias de ${anterior}.${tinhaCaido}`,
    };
  }

  function cobranca(): string {
    const fila = comConsultaMarcada(pacientes);
    const lembrete = paraSegunda
      ? ` ${paraSegunda} já ${
          paraSegunda === 1 ? "ficou" : "ficaram"
        } para a recepção na segunda.`
      : "";
    if (!fila.length) {
      return abertos.length
        ? `Ninguém com consulta marcada tem pagamento em aberto.${lembrete}`
        : "Tudo o que foi atendido já entrou no caixa.";
    }
    const total = dinheiroCurto(fila.reduce((t, p) => t + p.total, 0));
    return `${plural(fila.length, "paciente", "pacientes")} com consulta marcada ${
      fila.length === 1 ? "deve" : "devem"
    } ${total}. Dá para cobrar na recepção.${lembrete}`;
  }

  function avaliacoes(): string | null {
    const { pacientes: n } = avaliacoesSemProximoPasso(consultas);
    if (!n) return null;
    const quem =
      n === 1
        ? "1 pessoa fez avaliação e ainda não tem"
        : `${n} pessoas fizeram avaliação e ainda não têm`;
    return `Desde ${nomeDoMes(disponiveis[0].mes)}, ${quem} procedimento marcado nem realizado.`;
  }
}

/** Em novembro, a queda de Indicação foi compensada em parte por outros canais. */
function outrosCanais(
  { canais }: ResumoDoMes,
  puxou: Canal,
  direcao: "alta" | "queda",
): string {
  const contra = canais.filter(
    (c) =>
      c.canal !== puxou.canal &&
      (direcao === "queda" ? c.diferenca! > 0 : c.diferenca! < 0),
  );
  if (!contra.length) return "";
  const nomes = contra.map((c) => c.canal);
  const verbo =
    direcao === "queda"
      ? nomes.length === 1
        ? "cresceu e compensou"
        : "cresceram e compensaram"
      : nomes.length === 1
        ? "caiu e segurou"
        : "caíram e seguraram";
  return ` ${listar(nomes)} ${verbo} uma parte.`;
}
