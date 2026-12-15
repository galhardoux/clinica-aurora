/** Transforma as dívidas e os registros nos textos e números de A receber. */
import {
  diaDaSemana,
  diaMes,
  dinheiro,
  dinheiroCurto,
  listar,
  plural,
} from "./formato.ts";
import { somar } from "./metricas.ts";
import { diasEntre } from "./periodos.ts";
import {
  aplicarPagamentos,
  comConsultaMarcada,
  comMaisDe30Dias,
  estaEmAberto,
  idadeDaDivida,
  pacientesEmAberto,
  type PacienteEmAberto,
} from "./receber.ts";
import type { Registros } from "./registros.ts";
import type { Consulta, FormaPagamento } from "./tipos.ts";
import type { Kpi } from "./visaoGeral.ts";

export type Filtro = "consulta" | "mais30" | "segunda" | "todos";
export type Status = "Pendente" | "Contatado" | "Para segunda" | "Recebido";

export type PacienteNaFila = {
  paciente: string;
  status: Status;
  /** Tudo o que estava em aberto no começo, com a forma de pagamento do que já entrou. */
  itens: { consulta: Consulta; dias: number; forma: FormaPagamento | null }[];
  abertos: Consulta[];
  total: number;
  /** 2 em aberto, consulta terça, 15/12 */
  resumo: string;
  proximaConsulta: string;
  mensagem: string;
  dica: string;
};

export type AReceber = {
  titulo: string;
  texto: string;
  temEmAberto: boolean;
  numeros: Kpi[];
  idade: { rotulo: string; atendimentos: number; valor: number }[];
  filtros: { filtro: Filtro; rotulo: string; quantidade: number }[];
  /** Quem ainda deve vem primeiro; quem já pagou vai para o fim. */
  filas: Record<Filtro, PacienteNaFila[]>;
  /** Aparece quando ninguém do filtro está devendo. */
  vazio: Record<Filtro, string>;
};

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
    " ",
    " ",
  );
}

function dicaDeHorario(proxima: Consulta | null, hoje: string): string {
  // A recepção só cobra na segunda: antes disso, a visita já passou.
  const diasAteSegunda = (8 - new Date(`${hoje}T00:00:00Z`).getUTCDay()) % 7 || 7;
  if (proxima && diasEntre(hoje, proxima.data) < diasAteSegunda) {
    return `A consulta é ${diaDaSemana(proxima.data)}, ${diaMes(proxima.data)}, antes de segunda. Se preferir não escrever agora, avise a recepção para cobrar na visita.`;
  }
  const naConsulta = proxima
    ? ` Dá para cobrar na consulta de ${diaMes(proxima.data)}.`
    : "";
  return `Fora do horário comercial, uma cobrança pode incomodar. Se preferir, deixe para a recepção: na segunda, a lista estará neste computador, em “Para segunda”.${naConsulta}`;
}

export function montarAReceber(
  consultas: Consulta[],
  hoje: string,
  { pagamentos, situacoes }: Registros,
): AReceber {
  const atuais = aplicarPagamentos(consultas, pagamentos);
  const originais = pacientesEmAberto(consultas, hoje);
  const devendo = pacientesEmAberto(atuais, hoje);
  const quemDeve = new Map(devendo.map((p) => [p.paciente, p]));
  const pagos = originais.filter((p) => !quemDeve.has(p.paciente));

  const abertos = atuais.filter(estaEmAberto);
  const recebidos = originais
    .flatMap((p) => p.itens)
    .filter((i) => pagamentos[i.id]);
  const comConsulta = comConsultaMarcada(devendo);
  const itensComConsulta = comConsulta.flatMap((p) => p.itens);
  const antigos = abertos.filter((c) => diasEntre(c.data, hoje) > 30);
  const porValor = [...devendo].sort((a, b) => b.total - a.total);

  const devem: Record<Filtro, PacienteEmAberto[]> = {
    consulta: comConsulta,
    mais30: comMaisDe30Dias(devendo),
    segunda: porValor.filter((p) => situacoes[p.paciente] === "segunda"),
    todos: porValor,
  };
  const jaPagaram: Record<Filtro, PacienteEmAberto[]> = {
    consulta: comConsultaMarcada(pagos),
    mais30: comMaisDe30Dias(pagos),
    segunda: pagos.filter((p) => situacoes[p.paciente] === "segunda"),
    todos: pagos,
  };
  const fila = (f: Filtro) => [...devem[f], ...jaPagaram[f]].map(linha);
  const semFiltroAntigo = "Ninguém tem atendimento em aberto há mais de 30 dias.";

  return {
    titulo: abertos.length
      ? `${dinheiroCurto(somar(abertos))} de atendimentos já realizados não foram pagos`
      : "Nada a receber",
    texto: abertos.length
      ? `${abertos.length === 1 ? "É" : "São"} ${plural(abertos.length, "atendimento", "atendimentos")} de ${plural(devendo.length, "paciente", "pacientes")}. Esse valor fica fora do faturamento até ser recebido.`
      : "Tudo o que foi atendido já entrou no caixa.",
    temEmAberto: abertos.length > 0,
    numeros: [
      {
        rotulo: "Com consulta marcada",
        valor: dinheiroCurto(somar(itensComConsulta)),
        tendencia: null,
        detalhe: itensComConsulta.length ? "Comece por aqui" : "Tudo em dia",
        apoio: `${plural(itensComConsulta.length, "atendimento", "atendimentos")} de ${plural(comConsulta.length, "paciente", "pacientes")}`,
        destaque: itensComConsulta.length > 0,
      },
      {
        rotulo: "Em aberto há mais de 30 dias",
        valor: dinheiroCurto(somar(antigos)),
        tendencia: null,
        detalhe: plural(antigos.length, "atendimento", "atendimentos"),
        apoio: `${plural(devem.mais30.length, "paciente", "pacientes")}, com ou sem consulta`,
      },
      {
        rotulo: "Recuperado hoje",
        valor: dinheiro(somar(recebidos)),
        tendencia: null,
        detalhe: recebidos.length
          ? `${plural(recebidos.length, "atendimento recebido", "atendimentos recebidos")}`
          : "Nenhum pagamento ainda",
        apoio: "Entra no faturamento do mês do atendimento",
        positivo: recebidos.length > 0,
      },
    ],
    idade: idadeDaDivida(atuais, hoje),
    filtros: [
      { filtro: "consulta", rotulo: "Com consulta marcada" },
      { filtro: "mais30", rotulo: "Mais de 30 dias" },
      { filtro: "segunda", rotulo: "Para segunda" },
      { filtro: "todos", rotulo: "Todos" },
    ].map((f) => ({
      filtro: f.filtro as Filtro,
      rotulo: f.rotulo,
      quantidade: devem[f.filtro as Filtro].length,
    })),
    filas: {
      consulta: fila("consulta"),
      mais30: fila("mais30"),
      segunda: fila("segunda"),
      todos: fila("todos"),
    },
    vazio: {
      consulta: `Ninguém com consulta marcada tem pagamento em aberto.${
        devem.mais30.length ? " Veja os atendimentos com mais de 30 dias." : ""
      }`,
      mais30: semFiltroAntigo,
      segunda: "Nenhuma cobrança ficou para segunda.",
      todos: "Tudo o que foi atendido já entrou no caixa.",
    },
  };

  function linha({ paciente }: PacienteEmAberto): PacienteNaFila {
    const original = originais.find((p) => p.paciente === paciente)!;
    const deve = quemDeve.get(paciente);
    const proxima = original.proximaConsulta;
    const quando = proxima
      ? `${diaDaSemana(proxima.data)}, ${diaMes(proxima.data)}`
      : "";
    const quantos = original.itens.length;
    const parcial =
      deve && deve.itens.length < quantos ? ` de ${quantos}` : "";

    return {
      paciente,
      status: !deve
        ? "Recebido"
        : situacoes[paciente] === "contatado"
          ? "Contatado"
          : situacoes[paciente] === "segunda"
            ? "Para segunda"
            : "Pendente",
      itens: original.itens.map((consulta) => ({
        consulta,
        dias: diasEntre(consulta.data, hoje),
        forma: pagamentos[consulta.id] ?? null,
      })),
      abertos: deve?.itens ?? [],
      total: deve?.total ?? 0,
      resumo: deve
        ? `${deve.itens.length}${parcial} em aberto há ${deve.itens.length > 1 ? "até " : ""}${plural(deve.maiorAtraso, "dia", "dias")}. ${
            proxima ? `Consulta ${quando}` : "Sem consulta marcada"
          }`
        : `${plural(quantos, "atendimento recebido", "atendimentos recebidos")} hoje`,
      proximaConsulta: proxima
        ? `Próxima consulta: ${quando}, às ${proxima.hora.replace(":", "h")}, com ${proxima.profissional}`
        : "Sem consulta marcada",
      mensagem: deve ? mensagemDeCobranca(deve) : "",
      dica: dicaDeHorario(proxima, hoje),
    };
  }
}
