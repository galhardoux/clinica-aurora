import assert from "node:assert/strict";
import { test } from "node:test";
import { montarPaginaInicial } from "../src/lib/paginaInicial.ts";
import { aplicarPagamentos, estaEmAberto } from "../src/lib/receber.ts";
import type { Consulta } from "../src/lib/tipos.ts";
import { base, consulta, semNbsp } from "./apoio.ts";

const { consultas, hoje } = base;
const montar = (lista: Consulta[] = consultas) =>
  semNbsp(montarPaginaInicial(lista, hoje));
const inicio = montar();

/** Um atendimento pago em novembro e outro em dezembro. */
const novembroEDezembro = (novembro: number, dezembro: number) =>
  montar([
    consulta({ data: "2026-11-03", valor: novembro }),
    consulta({ data: "2026-12-03", valor: dezembro }),
  ]);

test("AC-01: diagnóstico de dezembro", () => {
  assert.equal(inicio.titulo, "Dezembro está 21% acima de novembro até aqui.");
  assert.match(inicio.previsao, /aproximadamente R\$ 166 mil/);
  assert.match(inicio.previsao, /melhor mês do trimestre/);
  assert.equal(inicio.emAberto, "R$ 64,1 mil");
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
  assert.equal(inicio.avaliacoes.numero, "21 pacientes");
  assert.equal(
    inicio.avaliacoes.detalhe,
    "São 29% dos 72 pacientes avaliados. 7 deles fizeram a avaliação em dezembro.",
  );
});

test("AC-09: sem nada em aberto, o alerta some e o faturamento sobe", () => {
  const todos = Object.fromEntries(
    consultas
      .filter(estaEmAberto)
      .map((c) => [c.id, [{ forma: "Pix" as const, parcelas: 1 }]]),
  );
  const v = montar(aplicarPagamentos(consultas, todos));
  assert.equal(v.emAberto, null);
  assert.deepEqual(v.aReceber, {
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
  assert.equal(v.previsao, "");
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
