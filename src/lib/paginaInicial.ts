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
  /** Nulo quando não há mês anterior. */
  anterior: number | null;
  variacao: Variacao | null;
};

export type MesNoGrafico = {
  nome: string;
  realizado: number;
  /** Quanto ainda deve entrar pela agenda. Zero nos meses fechados. */
  previsto: number;
  corrente: boolean;
  selecionado: boolean;
};

export type PontoDeAtencao = {
  titulo: string;
  numero: string;
  resumo: string;
  detalhe: string;
};

export type PaginaInicial = {
  titulo: string;
  /** Uma frase a mais sobre o mês: a previsão dele ou o total. */
  contexto: string;
  /** O que o título não conta. Nulo quando não há pagamento pendente. */
  atencao: string | null;
  indicadores: Indicador[];
  periodo: string;
  aReceber: { pendente: boolean; valor: string; linhas: string[] };
  mudanca: { titulo: string; texto: string };
  canais: {
    periodo: string;
    mesAtual: string;
    /** Nulo quando não há mês anterior. */
    mesAnterior: string | null;
    itens: CanalNoGrafico[];
  };
  meses: { itens: MesNoGrafico[]; nota: string | null };
  faltas: PontoDeAtencao;
  avaliacoes: PontoDeAtencao;
};

/** Meses com dados até hoje, do mais antigo ao corrente. */
export function mesesComDados(consultas: Consulta[], hoje: string) {
  const meses = new Set(
    consultas.filter((c) => c.data <= hoje).map((c) => mesDe(c.data)),
  );
  return [...meses]
    .sort()
    .map((mes) => ({ mes, nome: maiuscula(nomeDoMes(mes)) }));
}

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
  mes = mesDe(hoje),
): PaginaInicial {
  const resumo = resumirMes(consultas, mes, hoje);
  const { atual, comparacao, canais, intervalo } = resumo;
  const emAndamento = intervalo.parcial;
  const antes = comparacao?.resumo;
  const nome = nomeDoMes(mes);
  const anterior = nomeDoMes(mesAnterior(mes));
  const faturamento = comparar(atual.faturamento, antes?.faturamento);

  const abertos = consultas.filter(estaEmAberto);
  const antigos = abertos.filter((c) => diasEntre(c.data, hoje) > 30);
  const meses = mesesDoGrafico(consultas, hoje, mes);
  const primeiroMes = consultas
    .map((c) => c.data)
    .reduce((a, b) => (a < b ? a : b), hoje);
  const desde = nomeDoMes(primeiroMes);

  return {
    titulo: titulo(),
    contexto: emAndamento ? previsao() : totalDoMes(),
    atencao: atencao(),
    indicadores: indicadores(),
    periodo: emAndamento
      ? `Valores considerando o período de ${diaMes(intervalo.inicio)} até a data de hoje (${diaMes(hoje)}).`
      : `Valores do mês inteiro, de ${diaMes(intervalo.inicio)} a ${diaMes(intervalo.fim)}.`,
    aReceber: abertos.length
      ? {
          pendente: true,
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
          pendente: false,
          valor: dinheiro(0),
          linhas: ["Tudo o que foi atendido já entrou no caixa."],
        },
    mudanca: {
      titulo: antes
        ? `O que mudou em relação a ${anterior}`
        : "De onde veio o faturamento",
      texto: antes ? mudanca() : maiorCanal(),
    },
    canais: {
      periodo: emAndamento
        ? `Do dia 1 ao dia ${Number(hoje.slice(8))}${antes ? " de cada mês" : ""}`
        : "Mês inteiro",
      mesAtual: maiuscula(nome),
      mesAnterior: antes ? maiuscula(anterior) : null,
      itens: canais.map((c) => ({
        nome: c.canal,
        atual: c.valor,
        anterior: c.anterior,
        variacao: comparar(c.valor, c.anterior),
      })),
    },
    meses,
    faltas: faltas(),
    avaliacoes: avaliacoes(),
  };

  function titulo(): string {
    const doMes = maiuscula(nome);
    const ateAqui = emAndamento ? " até aqui" : "";
    if (!faturamento) {
      return `${doMes} faturou ${dinheiroCurto(atual.faturamento)}${ateAqui}.`;
    }
    const verbo = emAndamento ? "está" : "fechou";
    if (faturamento.direcao === "igual") {
      return `${doMes} ${verbo} igual a ${anterior}${ateAqui}.`;
    }
    const posicao = faturamento.direcao === "alta" ? "acima" : "abaixo";
    return `${doMes} ${verbo} ${faturamento.quanto} ${posicao} de ${anterior}${ateAqui}.`;
  }

  function totalDoMes(): string {
    return faturamento
      ? `O mês inteiro faturou ${dinheiroCurto(atual.faturamento)}.`
      : "";
  }

  /** No mês em andamento, vale tudo o que está em aberto. Num mês fechado, só o que é dele. */
  function atencao(): string | null {
    const lista = emAndamento
      ? abertos
      : abertos.filter((c) => mesDe(c.data) === mes);
    if (!lista.length) return null;
    const valor = dinheiroCurto(somar(lista));
    return emAndamento
      ? `${valor} de atendimentos que já aconteceram e não foram pagos.`
      : `${valor} de atendimentos de ${nome} ainda não foram pagos.`;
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
          : `em relação a${emAndamento ? "o mesmo período em" : ""} ${anterior} (${formatar(base)})`,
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
      return `Não há faturamento em ${anterior} para comparar.`;
    }
    const { direcao } = faturamento;
    if (direcao === "igual") {
      return emAndamento
        ? `Até ${diaMes(hoje)}, o faturamento é o mesmo dos mesmos dias de ${anterior}.`
        : `O faturamento é o mesmo de ${anterior}.`;
    }
    const puxou = canalQueMaisMudou(canais, direcao);
    const agora = emAndamento ? `até ${diaMes(hoje)}` : `em ${nome}`;
    const base = emAndamento
      ? `nos mesmos dias de ${anterior}`
      : `em ${anterior}`;
    return `A ${direcao} veio principalmente de ${puxou.canal}: ${dinheiroCurto(
      puxou.valor,
    )} ${agora}, contra ${dinheiroCurto(
      puxou.anterior ?? 0,
    )} ${base}.${recuperacao(resumo, puxou, direcao)}`;
  }

  function maiorCanal(): string {
    const [maior] = canais;
    if (!maior || !atual.faturamento) return `Nada entrou em ${nome}.`;
    return `${maior.canal} foi o canal que mais faturou: ${dinheiroCurto(
      maior.valor,
    )}, ${porcentagem(maior.valor / atual.faturamento)} do mês.`;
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
    const periodo = emAndamento ? `de 1 a ${diaMes(hoje)}` : `de ${nome}`;
    const perdidas = atual.faltas + atual.cancelamentos;
    const semVolta = pacientesSemNovaConsulta(consultas, hoje);
    const antesPerdidas = antes ? antes.faltas + antes.cancelamentos : 0;
    const detalhes = [
      antes &&
        `${emAndamento ? `No mesmo período de ${anterior}` : `Em ${anterior}`}, ${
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
        ? `em ${perdidas} das ${atual.marcados} consultas ${periodo} (${porcentagem(
            perdidas / atual.marcados,
          )}): ${plural(atual.faltas, "falta", "faltas")} e ${plural(
            atual.cancelamentos,
            "cancelamento",
            "cancelamentos",
          )}.`
        : `Nenhuma falta ou cancelamento nas consultas ${periodo}.`,
      detalhe: detalhes.filter(Boolean).join(" "),
    };
  }

  /** O número é do mês escolhido. O detalhe soma tudo, porque ainda dá para chamar. */
  function avaliacoes(): PontoDeAtencao {
    const { avaliados, semConversao, doMes } = avaliacoesSemConversao(
      consultas,
      mes,
    );
    const um = doMes === 1;
    return {
      titulo: "Avaliações sem conversão",
      numero: plural(doMes, "paciente", "pacientes"),
      resumo: doMes
        ? `${um ? "fez" : "fizeram"} avaliação em ${nome} e não ${
            um ? "tem" : "têm"
          } procedimento realizado nem marcado depois.`
        : `Nenhuma avaliação de ${nome} está sem procedimento realizado ou marcado depois.`,
      detalhe: semConversao
        ? `Desde ${desde}, ${semConversao === 1 ? "é" : "são"} ${semConversao} de ${plural(
            avaliados,
            "paciente avaliado",
            "pacientes avaliados",
          )} (${porcentagem(semConversao / avaliados)}).`
        : "",
    };
  }
}

/** O mês corrente leva junto a projeção da agenda. */
function mesesDoGrafico(
  consultas: Consulta[],
  hoje: string,
  selecionado: string,
): PaginaInicial["meses"] {
  const projecao = projetarMes(consultas, hoje);
  const itens = mesesComDados(consultas, hoje).map(
    ({ mes, nome }): MesNoGrafico => {
      const { faturamento } = resumirMes(consultas, mes, hoje).atual;
      const corrente = mes === mesDe(hoje);
      return {
        nome,
        realizado: faturamento,
        previsto: corrente && projecao ? projecao.total - faturamento : 0,
        corrente,
        selecionado: mes === selecionado,
      };
    },
  );
  const atual = itens.find((m) => m.corrente);
  return {
    itens,
    nota:
      atual && atual.previsto > 0
        ? `${atual.nome}: ${emMil(atual.realizado)} já entraram. O tracejado é a projeção de acordo com a agenda, já descontando faltas, cancelamentos e atendimentos não pagos.`
        : null,
  };
}
