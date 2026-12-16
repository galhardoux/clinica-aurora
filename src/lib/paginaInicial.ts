/** Transforma as métricas nos textos e números da Página inicial. */
import {
  diaMes,
  dinheiro,
  dinheiroCurto,
  emMil,
  emMilhares,
  maiuscula,
  nomeDoMes,
  plural,
  porcentagem,
} from "./formato.ts";
import {
  avaliacoesSemConversao,
  pacientesSemNovaConsulta,
  projetarMes,
  resumirMes,
  somar,
  variacao,
  type Canal,
  type ResumoDoMes,
} from "./metricas.ts";
import { diasEntre, mesAnterior, mesDe } from "./periodos.ts";
import { estaEmAberto } from "./receber.ts";
import type { Consulta } from "./tipos.ts";

export type Variacao = {
  direcao: "alta" | "queda" | "igual";
  /** 21% */
  quanto: string;
};

export type Indicador = {
  rotulo: string;
  valor: string;
  variacao: Variacao | null;
  comparacao: string;
  nota?: string;
};

export type CanalNoGrafico = {
  nome: string;
  atual: number;
  anterior: number;
  variacao: Variacao | null;
};

export type MesNoGrafico = {
  nome: string;
  realizado: number;
  /** Quanto ainda deve entrar pela agenda. Zero nos meses fechados. */
  previsto: number;
  corrente: boolean;
};

export type PontoDeAtencao = {
  titulo: string;
  numero: string;
  resumo: string;
  detalhe: string;
};

export type PaginaInicial = {
  titulo: string;
  previsao: string;
  /** R$ 64,1 mil. Nulo quando ninguém deve nada. */
  emAberto: string | null;
  indicadores: Indicador[];
  periodo: string;
  aReceber: { valor: string; linhas: string[] };
  mudanca: { titulo: string; texto: string };
  canais: {
    periodo: string;
    mesAtual: string;
    mesAnterior: string;
    itens: CanalNoGrafico[];
  };
  meses: { itens: MesNoGrafico[]; nota: string | null };
  faltas: PontoDeAtencao;
  avaliacoes: PontoDeAtencao;
};

/** Nula quando não há base para comparar. */
function comparar(
  atual: number | null,
  anterior: number | null | undefined,
): Variacao | null {
  if (atual === null || anterior === null || anterior === undefined)
    return null;
  const v = variacao(atual, anterior);
  if (v === null) return null;
  const quanto = porcentagem(v);
  // Uma diferença que some no arredondamento não é alta nem queda.
  if (quanto === "0%") return { direcao: "igual", quanto };
  return { direcao: v > 0 ? "alta" : "queda", quanto };
}

/** Canal que mais puxou o resultado na direção pedida. */
function canalQueMaisMudou(canais: Canal[], direcao: "alta" | "queda"): Canal {
  const peso = (c: Canal) => (c.diferenca ?? 0) * (direcao === "alta" ? 1 : -1);
  return canais.reduce((maior, c) => (peso(c) > peso(maior) ? c : maior));
}

const inteiro = (valor: number) => dinheiro(Math.round(valor));

export function montarPaginaInicial(
  consultas: Consulta[],
  hoje: string,
): PaginaInicial {
  const mes = mesDe(hoje);
  const resumo = resumirMes(consultas, mes, hoje);
  const { atual, comparacao, canais } = resumo;
  const antes = comparacao?.resumo;
  const nome = nomeDoMes(mes);
  const anterior = nomeDoMes(mesAnterior(mes));
  const faturamento = comparar(atual.faturamento, antes?.faturamento);

  const abertos = consultas.filter(estaEmAberto);
  const antigos = abertos.filter((c) => diasEntre(c.data, hoje) > 30);
  const meses = mesesDoGrafico(consultas, hoje);
  const primeiroMes = consultas
    .map((c) => c.data)
    .reduce((a, b) => (a < b ? a : b), hoje);
  const desde = nomeDoMes(primeiroMes);

  return {
    titulo: titulo(),
    previsao: previsao(),
    emAberto: abertos.length ? dinheiroCurto(somar(abertos)) : null,
    indicadores: indicadores(),
    periodo: `Valores considerando o período de ${diaMes(`${mes}-01`)} até a data de hoje (${diaMes(hoje)}).`,
    aReceber: abertos.length
      ? {
          valor: dinheiroCurto(somar(abertos)),
          linhas: [
            `${plural(abertos.length, "atendimento", "atendimentos")} de ${plural(
              new Set(abertos.map((c) => c.paciente)).size,
              "paciente",
              "pacientes",
            )} ainda ${abertos.length === 1 ? "está" : "estão"} com pagamento pendente`,
            `${plural(antigos.length, "atendimento", "atendimentos")} há mais de 30 dias`,
          ],
        }
      : {
          valor: dinheiro(0),
          linhas: ["Tudo o que foi atendido já entrou no caixa."],
        },
    mudanca: {
      titulo: `O que mudou em relação a ${anterior}`,
      texto: mudanca(),
    },
    canais: {
      periodo: `Do dia 1 ao dia ${Number(hoje.slice(8))} de cada mês`,
      mesAtual: maiuscula(nome),
      mesAnterior: maiuscula(anterior),
      itens: canais.map((c) => ({
        nome: c.canal,
        atual: c.valor,
        anterior: c.anterior ?? 0,
        variacao: comparar(c.valor, c.anterior),
      })),
    },
    meses,
    faltas: faltas(),
    avaliacoes: avaliacoes(),
  };

  function titulo(): string {
    const doMes = maiuscula(nome);
    if (!faturamento) {
      return `${doMes} faturou ${dinheiroCurto(atual.faturamento)} até aqui.`;
    }
    if (faturamento.direcao === "igual") {
      return `${doMes} está igual a ${anterior} até aqui.`;
    }
    const posicao = faturamento.direcao === "alta" ? "acima" : "abaixo";
    return `${doMes} está ${faturamento.quanto} ${posicao} de ${anterior} até aqui.`;
  }

  function previsao(): string {
    const projecao = projetarMes(consultas, hoje);
    if (!projecao) return "";
    const seriaOMelhor =
      meses.itens.length > 1 &&
      meses.itens.every((m) => m.corrente || m.realizado < projecao.total);
    return `Pela agenda, ${nome} deve faturar aproximadamente ${dinheiroCurto(
      emMilhares(projecao.total),
    )}${seriaOMelhor ? " e pode ser o melhor mês do trimestre" : ""}.`;
  }

  function indicadores(): Indicador[] {
    const indicador = (
      rotulo: string,
      valor: number | null,
      base: number | null | undefined,
      formatar: (valor: number) => string,
      nota?: string,
    ): Indicador => ({
      rotulo,
      valor: valor === null ? "Sem dados" : formatar(valor),
      variacao: comparar(valor, base),
      comparacao:
        base === null || base === undefined
          ? `Sem valores de ${anterior} para comparar`
          : `em relação ao mesmo período em ${anterior} (${formatar(base)})`,
      nota,
    });

    return [
      indicador(
        "Faturamento",
        atual.faturamento,
        antes?.faturamento,
        dinheiroCurto,
      ),
      indicador(
        "Atendimentos realizados",
        atual.realizados,
        antes?.realizados,
        String,
        atual.gratuitos
          ? plural(
              atual.gratuitos,
              "avaliação ou retorno gratuito",
              "avaliações e retornos gratuitos",
            )
          : undefined,
      ),
      indicador(
        "Valor médio por procedimento",
        atual.valorMedio,
        antes?.valorMedio,
        inteiro,
      ),
    ];
  }

  function mudanca(): string {
    if (!faturamento || !canais.length) {
      return `Ainda não há valores de ${anterior} para comparar.`;
    }
    const { direcao } = faturamento;
    if (direcao === "igual") {
      return `Até ${diaMes(hoje)}, o faturamento é o mesmo dos mesmos dias de ${anterior}.`;
    }
    const puxou = canalQueMaisMudou(canais, direcao);
    return `A ${direcao} veio principalmente de ${puxou.canal}: ${dinheiroCurto(
      puxou.valor,
    )} até ${diaMes(hoje)}, contra ${dinheiroCurto(
      puxou.anterior ?? 0,
    )} nos mesmos dias de ${anterior}.${recuperacao(resumo, puxou, direcao)}`;
  }

  /** Uma alta que só recupera a queda do mês passado precisa ser lida assim. */
  function recuperacao(
    { mes: corrente }: ResumoDoMes,
    puxou: Canal,
    direcao: "alta" | "queda",
  ): string {
    const fechado = resumirMes(consultas, mesAnterior(corrente), hoje);
    const diferenca =
      fechado.canais.find((c) => c.canal === puxou.canal)?.diferenca ?? 0;
    if (direcao !== "alta" || diferenca >= 0) return "";
    const doisAntes = nomeDoMes(mesAnterior(mesAnterior(corrente)));
    return ` Em ${anterior}, esse canal tinha caído ${dinheiroCurto(
      -diferenca,
    )} em relação a ${doisAntes}.`;
  }

  function faltas(): PontoDeAtencao {
    const perdidas = atual.faltas + atual.cancelamentos;
    const semVolta = pacientesSemNovaConsulta(consultas, hoje);
    const antesPerdidas = antes ? antes.faltas + antes.cancelamentos : 0;
    const detalhes = [
      antes &&
        `No mesmo período de ${anterior}, ${
          antesPerdidas === 1 ? "foi" : "foram"
        } ${antesPerdidas} de ${antes.marcados} (${porcentagem(
          antesPerdidas / antes.marcados,
        )}).`,
      semVolta > 0 &&
        `De quem faltou ou cancelou desde ${desde}, ${plural(
          semVolta,
          "paciente segue",
          "pacientes seguem",
        )} sem nova consulta.`,
    ];
    return {
      titulo: "Faltas e cancelamentos",
      numero: dinheiroCurto(atual.valorPerdido),
      resumo: perdidas
        ? `em ${perdidas} das ${atual.marcados} consultas de 1 a ${diaMes(hoje)} (${porcentagem(
            perdidas / atual.marcados,
          )}): ${plural(atual.faltas, "falta", "faltas")} e ${plural(
            atual.cancelamentos,
            "cancelamento",
            "cancelamentos",
          )}.`
        : `Nenhuma falta ou cancelamento de 1 a ${diaMes(hoje)}.`,
      detalhe: detalhes.filter(Boolean).join(" "),
    };
  }

  function avaliacoes(): PontoDeAtencao {
    const { avaliados, semConversao, doMes } = avaliacoesSemConversao(
      consultas,
      mes,
    );
    const um = semConversao === 1;
    return {
      titulo: "Avaliações sem conversão",
      numero: plural(semConversao, "paciente", "pacientes"),
      resumo: semConversao
        ? `${um ? "fez" : "fizeram"} avaliação desde ${desde} e não ${
            um ? "tem" : "têm"
          } procedimento realizado nem marcado depois.`
        : `Quem fez avaliação desde ${desde} já tem procedimento realizado ou marcado.`,
      detalhe: semConversao
        ? `${um ? "É" : "São"} ${porcentagem(semConversao / avaliados)} dos ${avaliados} pacientes avaliados.${
            doMes
              ? ` ${doMes} deles ${doMes === 1 ? "fez" : "fizeram"} a avaliação em ${nome}.`
              : ""
          }`
        : "",
    };
  }
}

/** Do mês mais antigo ao corrente, que leva junto a projeção da agenda. */
function mesesDoGrafico(
  consultas: Consulta[],
  hoje: string,
): PaginaInicial["meses"] {
  const corrente = mesDe(hoje);
  const projecao = projetarMes(consultas, hoje);
  const meses = new Set(
    consultas.filter((c) => c.data <= hoje).map((c) => mesDe(c.data)),
  );
  const itens = [...meses].sort().map((mes): MesNoGrafico => {
    const { faturamento } = resumirMes(consultas, mes, hoje).atual;
    const ehCorrente = mes === corrente;
    return {
      nome: maiuscula(nomeDoMes(mes)),
      realizado: faturamento,
      previsto: ehCorrente && projecao ? projecao.total - faturamento : 0,
      corrente: ehCorrente,
    };
  });
  const atual = itens.find((m) => m.corrente);
  return {
    itens,
    nota:
      atual && atual.previsto > 0
        ? `${atual.nome}: ${emMil(atual.realizado)} já entraram. O tracejado é a projeção de acordo com a agenda, já descontando faltas, cancelamentos e atendimentos não pagos.`
        : null,
  };
}
