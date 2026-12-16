import assert from "node:assert/strict";
import { test } from "node:test";
import {
  avaliacoesSemConversao,
  pacientesSemNovaConsulta,
  projetarMes,
  resumir,
  resumirMes,
  variacao,
} from "../src/lib/metricas.ts";
import { intervaloComparavel, intervaloDoMes } from "../src/lib/periodos.ts";
import { base, consulta } from "./apoio.ts";

const { consultas, hoje } = base;
const dezembro = resumirMes(consultas, "2026-12", hoje);
const novembro = resumirMes(consultas, "2026-11", hoje);
const outubro = resumirMes(consultas, "2026-10", hoje);

test("AC-11: faturamento soma só o que foi realizado e pago", () => {
  const lista = [
    consulta({ valor: 100 }),
    consulta({ valor: 200, pago: false }),
    consulta({ valor: 400, status: "cancelada", pago: true }),
    consulta({ valor: 800, status: "faltou", pago: false }),
    consulta({ valor: 1600, status: "agendada", pago: true }),
  ];
  const resumo = resumir(lista, intervaloDoMes("2026-12", hoje));
  assert.equal(resumo.faturamento, 100);
  assert.equal(resumo.realizados, 2);
});

test("AC-11: valores de referência dos dados do desafio", () => {
  assert.equal(outubro.atual.faturamento, 153910.5);
  assert.equal(novembro.atual.faturamento, 143914);
  assert.equal(dezembro.atual.faturamento, 56393);
});

test("AC-01: dezembro está 21% acima dos mesmos dias de novembro", () => {
  const antes = dezembro.comparacao!.resumo;
  assert.equal(antes.faturamento, 46517);
  const v = variacao(dezembro.atual.faturamento, antes.faturamento)!;
  assert.equal(Math.round(v * 100), 21);
});

test("AC-02: os outros KPIs de dezembro e a base de comparação", () => {
  const antes = dezembro.comparacao!.resumo;
  assert.equal(dezembro.atual.realizados, 60);
  assert.equal(antes.realizados, 51);
  assert.equal(dezembro.atual.faltas, 9);
  assert.equal(dezembro.atual.cancelamentos, 9);
  assert.equal(Math.round(dezembro.atual.valorMedio!), 1484);
  assert.equal(Math.round(antes.valorMedio!), 1292);
});

test("AC-03: Indicação lidera e explica a alta", () => {
  const [primeiro] = dezembro.canais;
  assert.deepEqual(primeiro, {
    canal: "Indicação",
    valor: 19354,
    anterior: 4810,
    diferenca: 14544,
  });
});

test("os canais somam o faturamento do período", () => {
  for (const mes of [outubro, novembro, dezembro]) {
    const soma = mes.canais.reduce((t, c) => t + c.valor, 0);
    assert.equal(soma, mes.atual.faturamento);
  }
});

test("AC-04: novembro compara com outubro inteiro e cai 6,5%", () => {
  assert.equal(novembro.comparacao!.intervalo.fim, "2026-10-31");
  const v = variacao(
    novembro.atual.faturamento,
    novembro.comparacao!.resumo.faturamento,
  )!;
  assert.equal(Math.round(v * 1000) / 10, -6.5);
});

test("AC-08: outubro não tem mês anterior para comparar", () => {
  assert.equal(outubro.comparacao, null);
  assert.ok(outubro.canais.every((c) => c.diferenca === null));
});

test("mês em andamento compara os mesmos dias; mês fechado, o mês inteiro", () => {
  assert.deepEqual(intervaloComparavel("2026-12", "2026-12-11"), {
    inicio: "2026-11-01",
    fim: "2026-11-11",
    parcial: true,
  });
  assert.equal(intervaloComparavel("2026-11", "2026-12-11").fim, "2026-10-31");
});

test("a comparação respeita meses mais curtos e a virada de ano", () => {
  assert.equal(intervaloComparavel("2026-03", "2026-03-31").fim, "2026-02-28");
  assert.equal(intervaloComparavel("2027-01", "2027-01-05").fim, "2026-12-05");
});

test("valor médio ignora atendimentos a R$ 0 e aceita período vazio", () => {
  const lista = [consulta({ valor: 300 }), consulta({ valor: 0 })];
  const dez = intervaloDoMes("2026-12", hoje);
  assert.equal(resumir(lista, dez).valorMedio, 300);
  assert.equal(resumir([], dez).valorMedio, null);
});

test("variação sem base anterior é nula, não infinita", () => {
  assert.equal(variacao(100, 0), null);
});

test("projeção de dezembro fica em aproximadamente R$ 166 mil", () => {
  const projecao = projetarMes(consultas, hoje)!;
  assert.equal(Math.round(projecao.taxa * 100), 64);
  assert.equal(Math.round(projecao.total / 1000), 166);
});

test("projeção: faturado + agenda × taxa dos meses fechados", () => {
  const lista = [
    consulta({ data: "2026-11-05", valor: 500 }),
    consulta({ data: "2026-11-06", valor: 500, status: "faltou", pago: false }),
    consulta({ data: "2026-12-02", valor: 100 }),
    consulta({
      data: "2026-12-20",
      valor: 400,
      status: "agendada",
      pago: false,
    }),
  ];
  assert.deepEqual(projetarMes(lista, hoje), {
    taxa: 0.5,
    agendado: 400,
    total: 300,
  });
  assert.equal(projetarMes([], hoje), null);
});

test("dezembro: 60 atendimentos, 19 gratuitos, 9 faltas e 9 cancelamentos", () => {
  const { atual, comparacao } = dezembro;
  assert.equal(atual.marcados, 78);
  assert.equal(atual.realizados, 60);
  assert.equal(atual.gratuitos, 19);
  assert.equal(atual.faltas, 9);
  assert.equal(atual.cancelamentos, 9);
  assert.equal(comparacao!.resumo.marcados, 75);
  assert.equal(
    comparacao!.resumo.faltas + comparacao!.resumo.cancelamentos,
    24,
  );
});

test("falta e cancelamento somam no valor perdido; agendada não", () => {
  const { valorPerdido } = resumir(
    [
      consulta({ valor: 100, status: "faltou", pago: false }),
      consulta({ valor: 200, status: "cancelada", pago: false }),
      consulta({ valor: 400, status: "agendada", pago: false }),
      consulta({ valor: 800 }),
    ],
    intervaloDoMes("2026-12", hoje),
  );
  assert.equal(valorPerdido, 300);
});

test("17 pacientes que faltaram ou cancelaram seguem sem nova consulta", () => {
  assert.equal(pacientesSemNovaConsulta(consultas, hoje), 17);
});

test("quem remarcou sai da conta; quem cancelou de novo, não", () => {
  const falta = consulta({ status: "faltou", pago: false });
  const depois = (status: "agendada" | "cancelada") =>
    consulta({ data: "2026-12-20", status, pago: false });
  const contar = (lista: (typeof falta)[]) =>
    pacientesSemNovaConsulta(lista, hoje);
  assert.equal(contar([falta]), 1);
  assert.equal(contar([falta, falta]), 1);
  assert.equal(contar([falta, depois("agendada")]), 0);
  assert.equal(contar([falta, depois("cancelada")]), 1);
  assert.equal(contar([depois("cancelada")]), 0);
});

test("avaliações sem conversão: 21 de 72 pacientes, 7 em dezembro", () => {
  assert.deepEqual(avaliacoesSemConversao(consultas, "2026-12"), {
    avaliados: 72,
    semConversao: 21,
    doMes: 7,
  });
});

test("avaliação com procedimento marcado depois sai da conta; cancelado não", () => {
  const avaliacao = consulta({ procedimento: "Avaliação", valor: 0 });
  const depois = (status: "agendada" | "cancelada") =>
    consulta({ data: "2026-12-20", status, pago: false });
  const contar = (lista: (typeof avaliacao)[]) =>
    avaliacoesSemConversao(lista, "2026-12").semConversao;
  assert.equal(contar([avaliacao, depois("agendada")]), 0);
  assert.equal(contar([avaliacao, depois("cancelada")]), 1);
  // Um retorno gratuito não é procedimento.
  assert.equal(contar([avaliacao, { ...depois("agendada"), valor: 0 }]), 1);
});
