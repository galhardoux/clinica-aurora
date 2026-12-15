import assert from "node:assert/strict";
import { test } from "node:test";
import { aplicarPagamentos, estaEmAberto } from "../src/lib/receber.ts";
import type { Consulta } from "../src/lib/tipos.ts";
import { mesesDisponiveis, montarVisaoGeral } from "../src/lib/visaoGeral.ts";
import { base, consulta, semNbsp } from "./apoio.ts";

const { consultas, hoje } = base;
const visao = (mes: string, lista: Consulta[] = consultas) =>
  semNbsp(montarVisaoGeral(lista, hoje, mes));
const textoDe = (v: ReturnType<typeof visao>) =>
  v.texto.inicio + v.texto.destaque + v.texto.fim;

test("os períodos vão do mês corrente para o mais antigo", () => {
  assert.deepEqual(
    mesesDisponiveis(consultas, hoje).map((p) => p.rotulo),
    ["Dezembro (até hoje)", "Novembro", "Outubro"],
  );
});

test("AC-01: diagnóstico de dezembro", () => {
  const v = visao("2026-12");
  assert.equal(v.titulo, "Dezembro está 21% acima de novembro até aqui.");
  assert.match(textoDe(v), /aproximadamente R\$ 166 mil/);
  assert.match(textoDe(v), /tem R\$ 64,1 mil de atendimentos/);
});

test("AC-02: KPIs com a base de comparação escrita", () => {
  const [faturamento, realizados, medio, receber] = visao("2026-12").kpis;
  assert.equal(faturamento.valor, "R$ 56,4 mil");
  assert.deepEqual(faturamento.tendencia, {
    direcao: "alta",
    quanto: "21%",
    base: "vs. novembro (R$ 46,5 mil)",
  });
  assert.equal(faturamento.apoio, "Outubro no mesmo período: R$ 61,9 mil");
  assert.equal(realizados.tendencia?.base, "vs. novembro (51)");
  assert.equal(medio.valor, "R$ 1.484");
  assert.equal(receber.valor, "R$ 64,1 mil");
  assert.equal(receber.detalhe, "42 atendimentos de 34 pacientes");
  assert.equal(receber.apoio, "29 atendimentos há mais de 30 dias");
});

test("mês fechado mostra só o que ficou em aberto daquele mês", () => {
  const doMes = consultas.filter(
    (c) => estaEmAberto(c) && c.data.startsWith("2026-11"),
  );
  const kpi = visao("2026-11").kpis[3];
  assert.equal(kpi.rotulo, "Ficou em aberto de novembro");
  assert.equal(kpi.detalhe, `${doMes.length} atendimentos`);
});

test("avaliações: diz desde quando e não afirma que ninguém marcou", () => {
  assert.equal(
    visao("2026-12").avaliacoes,
    "Desde outubro, 21 pessoas fizeram avaliação e ainda não têm procedimento marcado nem realizado.",
  );
});

test("AC-03: o porquê de dezembro cita Indicação com os dois valores", () => {
  const v = visao("2026-12");
  assert.equal(v.canalEmDestaque, "Indicação");
  assert.match(v.porque.texto, /Indicação: R\$ 19,4 mil.*R\$ 4,8 mil/);
});

test("AC-04: novembro compara com outubro inteiro", () => {
  const v = visao("2026-11");
  assert.equal(
    v.titulo,
    "Novembro faturou R$ 143,9 mil, 6,5% abaixo de outubro.",
  );
  assert.match(textoDe(v), /não preços menores: 165 contra 198/);
  assert.equal(v.colunas.comparacao, "vs. outubro");
});

test("AC-05: card de prioridade", () => {
  assert.equal(
    visao("2026-12").cobranca,
    "19 pacientes com consulta marcada devem R$ 36,7 mil. Dá para cobrar na recepção.",
  );
});

test("AC-08: outubro explica a falta de comparação e não mostra variação", () => {
  const v = visao("2026-10");
  assert.equal(v.titulo, "Outubro faturou R$ 153,9 mil.");
  assert.match(textoDe(v), /não há comparação/);
  assert.ok(v.kpis.every((k) => k.tendencia === null));
  assert.equal(v.colunas.comparacao, null);
});

test("AC-09: sem nada em aberto, o alerta e o botão somem", () => {
  const todos = Object.fromEntries(
    consultas.filter(estaEmAberto).map((c) => [c.id, "Pix" as const]),
  );
  const v = visao("2026-12", aplicarPagamentos(consultas, todos));
  assert.equal(v.temEmAberto, false);
  assert.match(textoDe(v), /todos os atendimentos já realizados estão pagos/);
  assert.equal(v.cobranca, "Tudo o que foi atendido já entrou no caixa.");
  assert.equal(v.kpis[3].destaque, false);
});

test("quando o mês está pior, a frase diz abaixo", () => {
  const v = visao("2026-12", [
    consulta({ data: "2026-11-03", valor: 200 }),
    consulta({ data: "2026-12-03", valor: 100 }),
  ]);
  assert.equal(v.titulo, "Dezembro está 50% abaixo de novembro até aqui.");
  assert.match(v.porque.texto, /^A queda veio principalmente de Instagram/);
});
