import assert from "node:assert/strict";
import { test } from "node:test";
import { montarAReceber } from "../src/lib/aReceber.ts";
import { resumirMes } from "../src/lib/metricas.ts";
import { aplicarPagamentos, estaEmAberto } from "../src/lib/receber.ts";
import {
  lerRegistros,
  mudarSituacao,
  registrarPagamento,
  SEM_REGISTROS,
  type Registros,
} from "../src/lib/registros.ts";
import type { Consulta } from "../src/lib/tipos.ts";
import { montarVisaoGeral } from "../src/lib/visaoGeral.ts";
import { base, consulta, semNbsp } from "./apoio.ts";

const { consultas, hoje } = base;
const ver = (r: Registros = SEM_REGISTROS, lista: Consulta[] = consultas) =>
  semNbsp(montarAReceber(lista, hoje, r));
const inicio = ver();
const abertos = consultas.filter(estaEmAberto);
const quantidades = (v: typeof inicio) => v.filtros.map((f) => f.quantidade);

test("AC-13: título, números e fila padrão", () => {
  assert.equal(
    inicio.titulo,
    "R$ 64,1 mil de atendimentos já realizados não foram pagos",
  );
  assert.match(inicio.texto, /^São 42 atendimentos de 34 pacientes\./);
  assert.deepEqual(
    inicio.numeros.map((n) => n.valor),
    ["R$ 36,7 mil", "R$ 41,3 mil", "R$ 0"],
  );
  assert.deepEqual(quantidades(inicio), [19, 26, 0, 34]);

  const primeira = inicio.filas.consulta[0];
  assert.equal(primeira.paciente, "Paciente 138");
  assert.equal(primeira.status, "Pendente");
  assert.match(primeira.resumo, /^1 em aberto há \d+ dias\. Consulta sábado, 12\/12$/);
});

test("AC-14: uma mensagem por paciente, com todos os atendimentos", () => {
  const p = inicio.filas.consulta.find((x) => x.paciente === "Paciente 016")!;
  assert.equal(p.itens.length, 2);
  for (const { consulta: c } of p.itens) {
    const dia = `${c.data.slice(8)}/${c.data.slice(5, 7)}`;
    assert.ok(p.mensagem.includes(`${c.procedimento} em ${dia}`));
  }
  assert.match(p.mensagem, /total de R\$ 4\.010/);
  assert.match(p.mensagem, /por Pix ou na sua próxima visita, dia 15\/12\?/);
});

test("a mensagem vai para o WhatsApp sem espaços especiais", () => {
  const { filas } = montarAReceber(consultas, hoje, SEM_REGISTROS);
  assert.ok(filas.todos.every((p) => !p.mensagem.includes("\u00a0")));
});

test("Todos começa por quem deve mais", () => {
  const totais = inicio.filas.todos.map((p) => p.total);
  assert.deepEqual(totais, [...totais].sort((a, b) => b - a));
});

test("30 dias exatos ainda não contam como mais de 30", () => {
  const v = ver(SEM_REGISTROS, [
    consulta({ data: "2026-11-11", pago: false, paciente: "A" }),
    consulta({ data: "2026-11-10", pago: false, paciente: "B" }),
  ]);
  assert.deepEqual(v.filas.mais30.map((p) => p.paciente), ["B"]);
  assert.equal(v.numeros[1].detalhe, "1 atendimento");
});

test("AC-21: sem consulta marcada, a pergunta muda", () => {
  const p = inicio.filas.todos.find(
    (x) => x.proximaConsulta === "Sem consulta marcada",
  )!;
  assert.match(p.mensagem, /acertar por Pix ou passar aqui na clínica\?/);
});

test("a dica não promete cobrança na segunda para quem vem no sábado", () => {
  const [sabado, segunda] = inicio.filas.consulta;
  assert.match(sabado.dica, /sábado, 12\/12, antes de segunda/);
  assert.match(segunda.dica, /Dá para cobrar na consulta de 14\/12\.$/);
});

test("AC-15 e AC-16: contatado e para segunda, com histórico", () => {
  const um = mudarSituacao(SEM_REGISTROS, "Paciente 138", "contatado", "21h40");
  assert.equal(ver(um.registros).filas.consulta[0].status, "Contatado");
  assert.deepEqual(um.registros.historico["Paciente 138"], [
    { hora: "21h40", texto: "Mensagem de cobrança aberta no WhatsApp" },
  ]);

  const dois = mudarSituacao(um.registros, "Paciente 138", "segunda", "21h41");
  const v = ver(dois.registros);
  assert.deepEqual(quantidades(v), [19, 26, 1, 34]);
  assert.equal(v.filas.segunda[0].status, "Para segunda");
  assert.equal(dois.registros.historico["Paciente 138"].length, 2);

  const tres = mudarSituacao(dois.registros, "Paciente 040", "segunda", "21h42");
  assert.equal(quantidades(ver(tres.registros))[2], 2);
});

test("quem paga pelo filtro Para segunda vai para o fim da fila, não some", () => {
  const marcadas = ["Paciente 138", "Paciente 040"].reduce(
    (r, p) => mudarSituacao(r, p, "segunda", "8h00").registros,
    SEM_REGISTROS,
  );
  const p = inicio.filas.consulta.find((x) => x.paciente === "Paciente 138")!;
  const v = ver(
    registrarPagamento(marcadas, p.abertos, "Pix", "8h01").registros,
  );
  assert.deepEqual(
    v.filas.segunda.map((x) => [x.paciente, x.status]),
    [
      ["Paciente 040", "Para segunda"],
      ["Paciente 138", "Recebido"],
    ],
  );
  assert.equal(quantidades(v)[2], 1);
});

test("AC-07: a Visão geral cita quem ficou para segunda", () => {
  const card = (n: number) =>
    montarVisaoGeral(consultas, hoje, "2026-12", n).cobranca;
  assert.match(card(2), /2 já ficaram para a recepção na segunda\.$/);
  assert.match(card(1), /1 já ficou para a recepção na segunda\.$/);
  assert.match(card(0), /cobrar na recepção\.$/);
});

test("AC-18: registrar atualiza o aviso, os números e o mês do atendimento", () => {
  const item = abertos.find(
    (c) => c.valor === 1290 && c.data.startsWith("2026-10"),
  )!;
  const { registros, aviso } = registrarPagamento(
    SEM_REGISTROS,
    [item],
    "Pix",
    "21h40",
  );
  assert.equal(
    semNbsp(aviso),
    "Pagamento de R$ 1.290 registrado. Faturamento de outubro atualizado.",
  );
  const v = ver(registros);
  assert.equal(v.numeros[2].valor, "R$ 1.290");
  assert.equal(v.numeros[2].positivo, true);
  assert.match(v.texto, /^São 41 atendimentos/);
  const outubro = resumirMes(
    aplicarPagamentos(consultas, registros.pagamentos),
    "2026-10",
    hoje,
  );
  assert.equal(outubro.atual.faturamento, 153910.5 + 1290);
});

test("AC-19: o estado anterior não muda, então desfazer volta tudo", () => {
  const antes = structuredClone(SEM_REGISTROS);
  registrarPagamento(SEM_REGISTROS, [abertos[0]], "Pix", "21h40");
  mudarSituacao(SEM_REGISTROS, abertos[0].paciente, "segunda", "21h40");
  assert.deepEqual(SEM_REGISTROS, antes);
  assert.deepEqual(ver(SEM_REGISTROS), inicio);
});

test("AC-20: receber tudo leva a paciente para o fim da fila", () => {
  const p = inicio.filas.consulta.find((x) => x.paciente === "Paciente 036")!;
  const { registros, aviso } = registrarPagamento(
    SEM_REGISTROS,
    p.abertos,
    "Dinheiro",
    "21h40",
  );
  assert.match(semNbsp(aviso), /^Pagamento de R\$ 5\.070 registrado\./);
  const v = ver(registros);
  const ultima = v.filas.consulta.at(-1)!;
  assert.equal(ultima.paciente, "Paciente 036");
  assert.equal(ultima.status, "Recebido");
  assert.equal(ultima.mensagem, "");
  assert.equal(ultima.total, 0);
  assert.equal(quantidades(v)[0], 18);
  assert.equal(v.filas.consulta.length, 19);
});

test("pagamento parcial mostra quantos faltam e cobra só o resto", () => {
  const p = inicio.filas.consulta.find((x) => x.paciente === "Paciente 016")!;
  const { registros } = registrarPagamento(
    mudarSituacao(SEM_REGISTROS, p.paciente, "contatado", "21h39").registros,
    [p.abertos[0]],
    "Pix",
    "21h40",
  );
  const depois = ver(registros).filas.consulta.find(
    (x) => x.paciente === p.paciente,
  )!;
  assert.match(depois.resumo, /^1 de 2 em aberto há \d+ dias/);
  assert.equal(depois.status, "Contatado");
  assert.equal(depois.total, p.abertos[1].valor);
  assert.match(depois.mensagem, /O pagamento do seu atendimento de/);
});

test("AC-22: filtro sem ninguém devendo explica o que fazer", () => {
  const so = [consulta({ data: "2026-10-01", pago: false })];
  assert.equal(
    ver(SEM_REGISTROS, so).vazio.consulta,
    "Ninguém com consulta marcada tem pagamento em aberto. Veja os atendimentos com mais de 30 dias.",
  );
  assert.equal(ver(SEM_REGISTROS, so).filas.consulta.length, 0);
});

test("AC-23: tudo recebido", () => {
  const registros = abertos.reduce(
    (r, c) => registrarPagamento(r, [c], "Pix", "21h40").registros,
    SEM_REGISTROS,
  );
  const v = ver(registros);
  assert.equal(v.titulo, "Nada a receber");
  assert.equal(v.texto, "Tudo o que foi atendido já entrou no caixa.");
  assert.equal(v.temEmAberto, false);
  assert.equal(v.numeros[2].valor, "R$ 64.107");
  assert.deepEqual(quantidades(v), [0, 0, 0, 0]);
});

test("AC-27: o que estava salvo volta igual, e lixo é ignorado", () => {
  const { registros } = registrarPagamento(
    mudarSituacao(SEM_REGISTROS, "Paciente 040", "segunda", "21h40").registros,
    [abertos[0]],
    "Pix",
    "21h41",
  );
  assert.deepEqual(lerRegistros(JSON.stringify(registros)), registros);
  for (const ruim of [null, "", "{", "[]", "null", '{"pagamentos":3}']) {
    assert.deepEqual(lerRegistros(ruim), SEM_REGISTROS);
  }
  assert.deepEqual(
    lerRegistros('{"pagamentos":{"c1":"Fiado","c2":"Pix"},"situacoes":{"a":1}}'),
    { ...SEM_REGISTROS, pagamentos: { c2: "Pix" } },
  );
});
