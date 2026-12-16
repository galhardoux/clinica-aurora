/** Transforma as dívidas e os registros nos textos e números de A receber. */
import {
  dataCurta,
  diaDaSemana,
  diaMes,
  dinheiro,
  dinheiroCurto,
  listar,
  maiuscula,
  nomeDoMes,
  plural,
} from "./formato.ts";
import { somar } from "./metricas.ts";
import { descreverFormas } from "./pagamento.ts";
import { diasEntre } from "./periodos.ts";
import {
  aplicarPagamentos,
  deveHaMaisDe30Dias,
  pacientesEmAberto,
  porUrgencia,
  temConsultaMarcada,
  type PacienteEmAberto,
} from "./receber.ts";
import type { Registros, Situacao } from "./registros.ts";
import type { Consulta } from "./tipos.ts";

export type Filtro = "consulta" | "mais30" | "pessoal" | "todos";

export type ItemDoPaciente = {
  consulta: Consulta;
  /** Realizado em 01/12 (há 10 dias) com Dra. Helena */
  detalhe: string;
  /** Pix + Cartão de crédito em 3x. Nulo enquanto não foi pago. */
  recebido: string | null;
};

export type PacienteNaLista = {
  paciente: string;
  quitado: boolean;
  /** Nula quando ninguém cobrou ainda ou quando não há mais o que cobrar. */
  situacao: Situacao | null;
  resumo: string;
  itens: ItemDoPaciente[];
  abertos: Consulta[];
  total: number;
  /** Terça (15/12), às 14h00, com Dra. Helena */
  proximaConsulta: string | null;
  /** Vazia quando não há o que cobrar. */
  mensagem: string;
  historico: { quando: string; texto: string }[];
};

export type AReceber = {
  titulo: string;
  texto: string;
  indicadores: { rotulo: string; valor: string; apoio: string }[];
  filtros: { filtro: Filtro; rotulo: string; quantidade: number }[];
  /** Quem ainda deve vem primeiro; quem já pagou vai para o fim. */
  listas: Record<Filtro, PacienteNaLista[]>;
  ordem: Record<Filtro, string>;
  /** Aparece quando a lista não tem ninguém. */
  vazio: Record<Filtro, string>;
};

export const ROTULO_DA_SITUACAO: Record<Situacao, string> = {
  contatado: "Contatado",
  pessoal: "Cobrar pessoalmente",
};

const FILTROS: Filtro[] = ["consulta", "mais30", "pessoal", "todos"];

const ROTULOS: Record<Filtro, string> = {
  consulta: "Com consulta marcada",
  mais30: "Mais de 30 dias pendente",
  pessoal: "Cobrar pessoalmente",
  todos: "Todos",
};

const VAZIO: Record<Filtro, string> = {
  consulta: "Ninguém com consulta marcada tem pagamento pendente.",
  mais30: "Ninguém tem pagamento pendente há mais de 30 dias.",
  pessoal:
    "Ninguém na lista ainda. Escolha um paciente e use “Cobrar pessoalmente”.",
  todos: "Tudo o que foi atendido já entrou no caixa.",
};

const haDias = (dias: number) =>
  dias === 0 ? "hoje" : `há ${plural(dias, "dia", "dias")}`;

const atendimentos = (n: number) => plural(n, "atendimento", "atendimentos");
const pacientes = (n: number) => plural(n, "paciente", "pacientes");

export function mensagemDeCobranca({
  itens,
  total,
  proximaConsulta,
}: PacienteEmAberto): string {
  const lista = listar(
    itens.map((i) => `${i.procedimento} em ${diaMes(i.data)}`),
  );
  const oQue =
    itens.length === 1
      ? `O pagamento do seu atendimento de ${lista} (${dinheiro(total)}) ficou em aberto.`
      : `O pagamento dos seus atendimentos de ${lista} (total de ${dinheiro(total)}) ficou em aberto.`;
  const pergunta = proximaConsulta
    ? `Você prefere acertar por Pix ou na sua próxima visita, dia ${diaMes(proximaConsulta.data)}?`
    : "Você prefere acertar por Pix ou passar aqui na clínica?";
  return `Oi, tudo bem? Aqui é da Clínica Aurora. ${oQue} ${pergunta} Qualquer dúvida, é só responder aqui.`.replaceAll(
    "\u00a0",
    " ",
  );
}

export function montarAReceber(
  consultas: Consulta[],
  hoje: string,
  { pagamentos, situacoes, historico }: Registros,
): AReceber {
  const originais = pacientesEmAberto(consultas, hoje);
  const devendo = pacientesEmAberto(
    aplicarPagamentos(consultas, pagamentos),
    hoje,
  );
  const quemDeve = new Map(devendo.map((p) => [p.paciente, p]));
  const quitados = originais.filter((p) => !quemDeve.has(p.paciente));

  const pertence: Record<Filtro, (p: PacienteEmAberto) => boolean> = {
    consulta: temConsultaMarcada,
    mais30: deveHaMaisDe30Dias,
    pessoal: (p) => situacoes[p.paciente] === "pessoal",
    todos: () => true,
  };
  const devemEm = (f: Filtro) => devendo.filter(pertence[f]).sort(porUrgencia);
  const listaDe = (f: Filtro) => [
    ...devemEm(f),
    ...quitados.filter(pertence[f]).sort(porUrgencia),
  ];
  const porFiltro = <T>(criar: (f: Filtro) => T) =>
    Object.fromEntries(FILTROS.map((f) => [f, criar(f)])) as Record<Filtro, T>;

  const abertos = devendo.flatMap((p) => p.itens);
  const antigos = abertos.filter((c) => diasEntre(c.data, hoje) > 30);
  const comConsulta = devemEm("consulta");
  const itensComConsulta = comConsulta.flatMap((p) => p.itens);
  const recebidos = originais
    .flatMap((p) => p.itens)
    .filter((i) => pagamentos[i.id]);

  return {
    titulo: abertos.length
      ? `${dinheiroCurto(somar(abertos))} de atendimentos já realizados ainda ${
          abertos.length === 1 ? "está" : "estão"
        } com pagamento pendente`
      : "Nenhum pagamento pendente",
    texto: abertos.length
      ? `${abertos.length === 1 ? "É" : "São"} ${atendimentos(abertos.length)} de ${pacientes(devendo.length)}. Esse valor fica fora do faturamento até ser recebido.`
      : "Tudo o que foi atendido já entrou no caixa.",
    indicadores: [
      {
        rotulo: "Com consulta marcada",
        valor: dinheiroCurto(somar(itensComConsulta)),
        apoio: `${atendimentos(itensComConsulta.length)} de ${pacientes(comConsulta.length)}`,
      },
      {
        rotulo: "Pendente há mais de 30 dias",
        valor: dinheiroCurto(somar(antigos)),
        apoio: `${atendimentos(antigos.length)}. ${pacientes(devemEm("mais30").length)} (com ou sem consulta)`,
      },
      {
        rotulo: "Recuperado hoje",
        valor: dinheiro(somar(recebidos)),
        apoio: recebidos.length
          ? `${atendimentos(recebidos.length)}. ${
              recebidos.length === 1 ? "Entra" : "Entram"
            } no faturamento de ${mesesDe(recebidos)}`
          : "Entra no faturamento do mês do atendimento",
      },
    ],
    filtros: FILTROS.map((filtro) => ({
      filtro,
      rotulo: ROTULOS[filtro],
      quantidade: devemEm(filtro).length,
    })),
    listas: porFiltro((f) => listaDe(f).map(linha)),
    ordem: porFiltro(
      (f) =>
        `Da consulta mais próxima à mais distante.${
          listaDe(f).every(temConsultaMarcada)
            ? ""
            : " Sem consulta marcada, do pagamento pendente há mais tempo ao mais recente."
        }`,
    ),
    vazio: VAZIO,
  };

  function linha({ paciente }: PacienteEmAberto): PacienteNaLista {
    const original = originais.find((p) => p.paciente === paciente)!;
    const deve = quemDeve.get(paciente);
    return {
      paciente,
      quitado: !deve,
      situacao: (deve && situacoes[paciente]) ?? null,
      resumo: deve
        ? resumoDaDivida(deve)
        : `${plural(original.itens.length, "pagamento registrado", "pagamentos registrados")} hoje`,
      itens: original.itens.map((consulta) => ({
        consulta,
        detalhe: `Realizado em ${diaMes(consulta.data)} (${haDias(
          diasEntre(consulta.data, hoje),
        )}) com ${consulta.profissional}`,
        recebido: pagamentos[consulta.id]
          ? descreverFormas(pagamentos[consulta.id])
          : null,
      })),
      abertos: deve?.itens ?? [],
      total: deve?.total ?? 0,
      proximaConsulta:
        original.proximaConsulta && descreverConsulta(original.proximaConsulta),
      mensagem: deve ? mensagemDeCobranca(deve) : "",
      historico: [
        ...(historico[paciente] ?? []).map(({ data, texto }) => ({
          quando: dataCurta(data),
          texto,
        })),
        ...original.itens.toReversed().map((c) => ({
          quando: dataCurta(c.data),
          texto: `Atendimento de ${c.procedimento} realizado, sem pagamento registrado`,
        })),
      ],
    };
  }
}

const mesesDe = (itens: Consulta[]) => {
  const datas = itens.map((i) => i.data).sort();
  return listar([...new Set(datas.map(nomeDoMes))]);
};

function resumoDaDivida({
  itens,
  maiorAtraso,
  proximaConsulta: proxima,
}: PacienteEmAberto): string {
  const pendentes = plural(
    itens.length,
    "pagamento pendente",
    "pagamentos pendentes",
  );
  const atraso =
    itens.length > 1 && maiorAtraso > 0
      ? `há até ${plural(maiorAtraso, "dia", "dias")}`
      : haDias(maiorAtraso);
  const consulta = proxima
    ? `Consulta ${diaDaSemana(proxima.data)} (${diaMes(proxima.data)})`
    : "Sem consulta marcada";
  return `${pendentes} ${atraso}. ${consulta}`;
}

const descreverConsulta = ({ data, hora, profissional }: Consulta) =>
  `${maiuscula(diaDaSemana(data))} (${diaMes(data)}), às ${hora.replace(":", "h")}, com ${profissional}`;
