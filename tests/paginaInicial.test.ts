import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mesesComDados,
  montarPaginaInicial,
} from "../src/lib/paginaInicial.ts";
import { aplicarPagamentos, estaEmAberto } from "../src/lib/receber.ts";
import type { Consulta } from "../src/lib/tipos.ts";
import { base, consulta, semNbsp } from "./apoio.ts";

const { consultas, hoje } = base;
const montar = (lista: Consulta[] = consultas, mes?: string) =>
  semNbsp(montarPaginaInicial(lista, hoje, mes));
const inicio = montar();

/** Um atendimento pago em novembro e outro em dezembro. */
const novembroEDezembro = (novembro: number, dezembro: number) =>
  montar([
    consulta({ data: "2026-11-03", valor: novembro }),
    consulta({ data: "2026-12-03", valor: dezembro }),
  ]);

test("AC-01: diagnóstico de dezembro", () => {
  assert.equal(inicio.titulo, "Dezembro está 21% acima de novembro até aqui.");
  assert.match(inicio.contexto, /aproximadamente R\$ 166 mil/);
  assert.match(inicio.contexto, /melhor mês do trimestre/);
  assert.equal(
    inicio.atencao,
    "R$ 64,1 mil de atendimentos que já aconteceram e não foram pagos.",
  );
});

test("AC-02: indicadores com a base de comparação escrita", () => {
  assert.deepEqual(inicio.indicadores, [
    {
      rotulo: "Faturamento",
      valor: "R$ 56,4 mil",
      variacao: { direcao: "alta", quanto: "21%" },
      comparacao: "em relação ao mesmo período em novembro (R$ 46,5 mil)",
    },
    {
      rotulo: "Atendimentos realizados",
      valor: "60",
      variacao: { direcao: "alta", quanto: "18%" },
      comparacao: "em relação ao mesmo período em novembro (51)",
      nota: "19 avaliações e retornos gratuitos",
    },
    {
      rotulo: "Valor médio por procedimento",
      valor: "R$ 1.484",
      variacao: { direcao: "alta", quanto: "15%" },
      comparacao: "em relação ao mesmo período em novembro (R$ 1.292)",
    },
  ]);
  assert.equal(
    inicio.periodo,
    "Valores considerando o período de 01/12 até a data de hoje (11/12).",
  );
});

test("AC-05: o que falta receber, de todos os meses", () => {
  assert.deepEqual(inicio.aReceber, {
    pendente: true,
    valor: "R$ 64,1 mil",
    linhas: [
      "42 atendimentos de 34 pacientes ainda estão com pagamento pendente",
      "29 atendimentos há mais de 30 dias",
    ],
  });
});

test("AC-03: a mudança cita Indicação com os dois valores e a queda anterior", () => {
  assert.equal(inicio.mudanca.titulo, "O que mudou em relação a novembro");
  assert.match(
    inicio.mudanca.texto,
    /Indicação: R\$ 19,4 mil.*R\$ 4,8 mil.*caído R\$ 32,1 mil em relação a outubro/,
  );
});

test("os gráficos recebem cinco canais e três meses, só dezembro com projeção", () => {
  const { canais, meses } = inicio;
  assert.deepEqual(
    canais.itens.map((c) => [c.nome, c.variacao]),
    [
      ["Indicação", { direcao: "alta", quanto: "302%" }],
      ["Instagram", { direcao: "alta", quanto: "3,6%" }],
      ["Google", { direcao: "queda", quanto: "31%" }],
      ["Tráfego pago", { direcao: "alta", quanto: "66%" }],
      ["WhatsApp", { direcao: "queda", quanto: "40%" }],
    ],
  );
  assert.deepEqual(
    meses.itens.map((m) => [m.nome, m.realizado, Math.round(m.previsto)]),
    [
      ["Outubro", 153910.5, 0],
      ["Novembro", 143914, 0],
      ["Dezembro", 56393, 109251],
    ],
  );
  assert.match(meses.nota!, /^Dezembro: 56,4 mil já entraram\./);
});

test("faltas e cancelamentos, com o mesmo período de novembro", () => {
  assert.equal(inicio.faltas.numero, "R$ 21,7 mil");
  assert.equal(
    inicio.faltas.resumo,
    "em 18 das 78 consultas de 1 a 11/12 (23%): 9 faltas e 9 cancelamentos.",
  );
  assert.equal(
    inicio.faltas.detalhe,
    "No mesmo período de novembro, foram 24 de 75 (32%). De quem faltou ou cancelou desde outubro, 17 pacientes seguem sem nova consulta.",
  );
});

test("avaliações sem conversão", () => {
  assert.equal(inicio.avaliacoes.numero, "7 pacientes");
  assert.match(inicio.avaliacoes.resumo, /^fizeram avaliação em dezembro/);
  assert.equal(
    inicio.avaliacoes.detalhe,
    "Desde outubro, são 21 de 72 pacientes avaliados (29%).",
  );
});

test("AC-09: sem nada em aberto, o alerta some e o faturamento sobe", () => {
  const todos = Object.fromEntries(
    consultas
      .filter(estaEmAberto)
      .map((c) => [c.id, [{ forma: "Pix" as const, parcelas: 1 }]]),
  );
  const v = montar(aplicarPagamentos(consultas, todos));
  assert.equal(v.atencao, null);
  assert.deepEqual(v.aReceber, {
    pendente: false,
    valor: "R$ 0",
    linhas: ["Tudo o que foi atendido já entrou no caixa."],
  });
  assert.notEqual(v.indicadores[0].valor, inicio.indicadores[0].valor);
});

test("mês pior diz abaixo; mês igual não diz nem acima nem abaixo", () => {
  const pior = novembroEDezembro(200, 100);
  assert.equal(pior.titulo, "Dezembro está 50% abaixo de novembro até aqui.");
  assert.match(pior.mudanca.texto, /^A queda veio principalmente de Instagram/);

  for (const igual of [
    novembroEDezembro(100, 100),
    novembroEDezembro(100000, 100001),
  ]) {
    assert.equal(igual.titulo, "Dezembro está igual a novembro até aqui.");
    assert.doesNotMatch(JSON.stringify(igual), /acima|abaixo|\balta|queda/);
  }
});

test("AC-08: sem mês anterior, explica a falta de comparação", () => {
  const v = montar([consulta({ data: "2026-12-03", valor: 1290 })]);
  assert.equal(v.titulo, "Dezembro faturou R$ 1,3 mil até aqui.");
  assert.equal(v.contexto, "");
  assert.ok(v.indicadores.every((i) => i.variacao === null));
  assert.equal(
    v.indicadores[0].comparacao,
    "Sem valores de novembro para comparar",
  );
  assert.equal(v.meses.nota, null);
});

test("com um só de cada, os textos ficam no singular", () => {
  const v = montar([
    consulta({ data: "2026-12-02", paciente: "A", pago: false }),
    consulta({
      data: "2026-12-03",
      paciente: "B",
      status: "faltou",
      pago: false,
    }),
    consulta({
      data: "2026-12-04",
      paciente: "C",
      procedimento: "Avaliação",
      valor: 0,
    }),
  ]);
  assert.equal(
    v.aReceber.linhas[0],
    "1 atendimento de 1 paciente ainda está com pagamento pendente",
  );
  assert.match(v.faltas.resumo, /1 falta e 0 cancelamentos\.$/);
  assert.match(v.faltas.detalhe, /1 paciente segue sem nova consulta\.$/);
  assert.equal(v.avaliacoes.numero, "1 paciente");
  assert.match(v.avaliacoes.resumo, /^fez avaliação .* não tem procedimento/);
});

test("a navegação tem os meses com dados, do mais antigo ao corrente", () => {
  assert.deepEqual(mesesComDados(consultas, hoje), [
    { mes: "2026-10", nome: "Outubro" },
    { mes: "2026-11", nome: "Novembro" },
    { mes: "2026-12", nome: "Dezembro" },
  ]);
});

test("mês fechado: compara meses inteiros e não fala em andamento", () => {
  const v = montar(consultas, "2026-11");
  assert.equal(v.titulo, "Novembro fechou 6,5% abaixo de outubro.");
  assert.equal(v.contexto, "O mês inteiro faturou R$ 143,9 mil.");
  assert.equal(
    v.atencao,
    "R$ 25,3 mil de atendimentos de novembro ainda não foram pagos.",
  );
  assert.equal(v.periodo, "Valores do mês inteiro, de 01/11 a 30/11.");
  assert.equal(
    v.indicadores[0].comparacao,
    "em relação a outubro (R$ 153,9 mil)",
  );
  assert.equal(
    v.mudanca.texto,
    "A queda veio principalmente de Indicação: R$ 26,5 mil em novembro, contra R$ 58,6 mil em outubro.",
  );
  assert.equal(
    v.faltas.resumo,
    "em 50 das 215 consultas de novembro (23%): 25 faltas e 25 cancelamentos.",
  );
  assert.equal(v.avaliacoes.numero, "10 pacientes");
  const { meses, aReceber, ...doMes } = v;
  assert.doesNotMatch(
    JSON.stringify(doMes),
    /até aqui|mesmo período|mesmos dias|11\/12|deve faturar/,
  );
  assert.deepEqual(aReceber, inicio.aReceber, "a dívida é de todos os meses");
  assert.deepEqual(
    meses.itens.filter((m) => m.selecionado).map((m) => m.nome),
    ["Novembro"],
  );
});

test("primeiro mês: sem comparação, mostra de onde veio o faturamento", () => {
  const v = montar(consultas, "2026-10");
  assert.equal(v.titulo, "Outubro faturou R$ 153,9 mil.");
  assert.equal(v.contexto, "");
  assert.equal(v.mudanca.titulo, "De onde veio o faturamento");
  assert.equal(
    v.mudanca.texto,
    "Indicação foi o canal que mais faturou: R$ 58,6 mil, 38% do mês.",
  );
  assert.equal(v.canais.mesAnterior, null);
  assert.ok(v.canais.itens.every((c) => c.anterior === null && !c.variacao));
});
