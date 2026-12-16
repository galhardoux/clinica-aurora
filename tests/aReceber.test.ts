import assert from "node:assert/strict";
import { test } from "node:test";
import { montarAReceber } from "../src/lib/aReceber.ts";
import { resumirMes } from "../src/lib/metricas.ts";
import {
  alternarForma,
  digitarValor,
  mudarParcelas,
} from "../src/lib/pagamento.ts";
import { aplicarPagamentos, estaEmAberto } from "../src/lib/receber.ts";
import {
  alternarCobrancaPessoal,
  lerRegistros,
  marcarContatado,
  registrarPagamento,
  SEM_REGISTROS,
  type Registros,
} from "../src/lib/registros.ts";
import type { Consulta } from "../src/lib/tipos.ts";
import { base, consulta, numaForma, semNbsp } from "./apoio.ts";

const { consultas, hoje } = base;
const ver = (r: Registros = SEM_REGISTROS, lista: Consulta[] = consultas) =>
  semNbsp(montarAReceber(lista, hoje, r));
const inicio = ver();
const abertos = consultas.filter(estaEmAberto);
const quantidades = (v: typeof inicio) => v.filtros.map((f) => f.quantidade);
const achar = (v: typeof inicio, paciente: string) =>
  v.listas.todos.find((p) => p.paciente === paciente)!;
const pagar = (r: Registros, itens: Consulta[]) =>
  registrarPagamento(r, itens, numaForma(), hoje).registros;

test("AC-13: título, números e lista inicial", () => {
  assert.equal(
    inicio.titulo,
    "R$ 64,1 mil de atendimentos já realizados ainda estão com pagamento pendente",
  );
  assert.match(inicio.texto, /^São 42 atendimentos de 34 pacientes\./);
  assert.deepEqual(
    inicio.indicadores.map((n) => [n.valor, n.apoio]),
    [
      ["R$ 36,7 mil", "24 atendimentos de 19 pacientes"],
      ["R$ 41,3 mil", "29 atendimentos. 26 pacientes (com ou sem consulta)"],
      ["R$ 0", "Entra no faturamento do mês do atendimento"],
    ],
  );
  assert.deepEqual(quantidades(inicio), [19, 26, 0, 34]);

  const primeira = inicio.listas.consulta[0];
  assert.equal(primeira.paciente, "Paciente 138");
  assert.equal(primeira.situacao, null);
  assert.equal(
    primeira.resumo,
    "1 pagamento pendente há 8 dias. Consulta sábado (12/12)",
  );
  assert.equal(
    primeira.proximaConsulta,
    "Sábado (12/12), às 14h30, com Dr. Rafael",
  );
});

test("todas as listas seguem a mesma ordem, e o texto só cita o que ela tem", () => {
  const ordem = inicio.listas.todos.map((p) => p.paciente);
  for (const lista of [inicio.listas.consulta, inicio.listas.mais30]) {
    const nomes = lista.map((p) => p.paciente);
    assert.deepEqual(
      nomes,
      ordem.filter((p) => nomes.includes(p)),
    );
  }
  assert.doesNotMatch(inicio.ordem.consulta, /Sem consulta marcada/);
  assert.match(inicio.ordem.todos, /Sem consulta marcada/);
});

test("AC-14: uma mensagem por paciente, com todos os atendimentos", () => {
  const p = achar(inicio, "Paciente 016");
  assert.equal(p.itens.length, 2);
  for (const { consulta: c } of p.itens) {
    const dia = `${c.data.slice(8)}/${c.data.slice(5, 7)}`;
    assert.ok(p.mensagem.includes(`${c.procedimento} em ${dia}`));
  }
  assert.match(p.mensagem, /total de R\$ 4\.010/);
  assert.match(p.mensagem, /por Pix ou na sua próxima visita, dia 15\/12\?/);
});

test("a mensagem vai para o WhatsApp sem espaços especiais", () => {
  const { listas } = montarAReceber(consultas, hoje, SEM_REGISTROS);
  assert.ok(listas.todos.every((p) => !p.mensagem.includes(" ")));
});

test("AC-21: sem consulta marcada, a pergunta muda", () => {
  const p = inicio.listas.todos.find((x) => x.proximaConsulta === null)!;
  assert.match(p.mensagem, /acertar por Pix ou passar aqui na clínica\?/);
});

test("AC-15: contatado aparece na lista e no histórico", () => {
  const { registros, aviso } = marcarContatado(
    SEM_REGISTROS,
    "Paciente 138",
    hoje,
  );
  assert.equal(aviso, "Paciente 138 marcado como contatado.");
  const p = achar(ver(registros), "Paciente 138");
  assert.equal(p.situacao, "contatado");
  assert.deepEqual(p.historico[0], {
    quando: "11/12/26",
    texto: "Cobrança aberta no WhatsApp",
  });
  assert.equal(p.historico.length, 2);
});

test("AC-16: cobrar pessoalmente entra e sai da lista", () => {
  const entra = alternarCobrancaPessoal(SEM_REGISTROS, "Paciente 138", hoje);
  const v = ver(entra.registros);
  assert.deepEqual(quantidades(v), [19, 26, 1, 34]);
  assert.equal(v.listas.pessoal[0].situacao, "pessoal");

  const sai = alternarCobrancaPessoal(entra.registros, "Paciente 138", hoje);
  assert.deepEqual(quantidades(ver(sai.registros)), [19, 26, 0, 34]);
  assert.deepEqual(sai.registros.situacoes, {});
  assert.equal(sai.registros.historico["Paciente 138"].length, 2);
});

test("quem paga pela lista Cobrar pessoalmente vai para o fim, não some", () => {
  const marcados = ["Paciente 138", "Paciente 040"].reduce(
    (r, p) => alternarCobrancaPessoal(r, p, hoje).registros,
    SEM_REGISTROS,
  );
  const v = ver(pagar(marcados, achar(inicio, "Paciente 138").abertos));
  assert.deepEqual(
    v.listas.pessoal.map((x) => [x.paciente, x.quitado, x.situacao]),
    [
      ["Paciente 040", false, "pessoal"],
      ["Paciente 138", true, null],
    ],
  );
  assert.equal(quantidades(v)[2], 1);
});

test("AC-18: registrar atualiza o aviso, os números e o mês do atendimento", () => {
  const item = abertos.find(
    (c) => c.valor === 1290 && c.data.startsWith("2026-10"),
  )!;
  const { registros, aviso } = registrarPagamento(
    SEM_REGISTROS,
    [item],
    numaForma(),
    hoje,
  );
  assert.equal(
    semNbsp(aviso),
    "R$ 1.290 recebidos. Entram no faturamento de outubro.",
  );
  const v = ver(registros);
  assert.equal(v.indicadores[2].valor, "R$ 1.290");
  assert.equal(
    v.indicadores[2].apoio,
    "1 atendimento. Entra no faturamento de outubro",
  );
  assert.match(v.texto, /^São 41 atendimentos/);
  const outubro = resumirMes(
    aplicarPagamentos(consultas, registros.pagamentos),
    "2026-10",
    hoje,
  );
  assert.equal(outubro.atual.faturamento, 153910.5 + 1290);
});

test("pagamento combinado e parcelado aparece no item, no aviso e no histórico", () => {
  const CREDITO = "Cartão de crédito";
  const p = achar(inicio, "Paciente 138");
  const total = p.total * 100;
  const duas = alternarForma(alternarForma([], "Pix", total), CREDITO, total);
  const partes = mudarParcelas(
    digitarValor(duas, "Pix", 69000, total),
    CREDITO,
    4,
  );
  const { registros, aviso } = registrarPagamento(
    SEM_REGISTROS,
    p.abertos,
    partes,
    hoje,
  );
  assert.equal(
    semNbsp(aviso),
    "R$ 2.690 registrados. O total entra no faturamento de dezembro.",
  );
  const depois = achar(ver(registros), "Paciente 138");
  assert.equal(depois.itens[0].recebido, "Pix + Cartão de crédito em 4x");
  assert.equal(
    depois.historico[0].texto,
    "Pagamento de R$ 2.690 registrado (Pix R$ 690 + Cartão de crédito R$ 2.000 em 4x)",
  );
});

test("AC-19: o estado anterior não muda, então desfazer volta tudo", () => {
  const antes = structuredClone(SEM_REGISTROS);
  pagar(SEM_REGISTROS, [abertos[0]]);
  marcarContatado(SEM_REGISTROS, abertos[0].paciente, hoje);
  alternarCobrancaPessoal(SEM_REGISTROS, abertos[0].paciente, hoje);
  assert.deepEqual(SEM_REGISTROS, antes);
  assert.deepEqual(ver(SEM_REGISTROS), inicio);
});

test("AC-20: receber tudo leva o paciente para o fim da lista", () => {
  const v = ver(pagar(SEM_REGISTROS, achar(inicio, "Paciente 036").abertos));
  const ultimo = v.listas.consulta.at(-1)!;
  assert.equal(ultimo.paciente, "Paciente 036");
  assert.equal(ultimo.quitado, true);
  assert.equal(ultimo.resumo, "3 pagamentos registrados hoje");
  assert.equal(ultimo.mensagem, "");
  assert.equal(ultimo.total, 0);
  assert.equal(quantidades(v)[0], 18);
  assert.equal(v.listas.consulta.length, 19);
});

test("pagamento parcial cobra só o resto e mantém a situação", () => {
  const p = achar(inicio, "Paciente 016");
  const contatado = marcarContatado(SEM_REGISTROS, p.paciente, hoje).registros;
  const depois = achar(ver(pagar(contatado, [p.abertos[0]])), p.paciente);
  assert.match(depois.resumo, /^1 pagamento pendente há \d+ dias/);
  assert.equal(depois.situacao, "contatado");
  assert.equal(depois.total, p.abertos[1].valor);
  assert.match(depois.mensagem, /O pagamento do seu atendimento de/);
  assert.deepEqual(
    depois.itens.map((i) => i.recebido),
    ["Pix", null],
  );
});

test("AC-22: lista sem ninguém explica por quê", () => {
  const v = ver(SEM_REGISTROS, [consulta({ data: "2026-10-01", pago: false })]);
  assert.equal(v.listas.consulta.length, 0);
  assert.equal(
    v.vazio.consulta,
    "Ninguém com consulta marcada tem pagamento pendente.",
  );
});

test("AC-23: tudo recebido", () => {
  const v = ver(abertos.reduce((r, c) => pagar(r, [c]), SEM_REGISTROS));
  assert.equal(v.titulo, "Nenhum pagamento pendente");
  assert.equal(v.texto, "Tudo o que foi atendido já entrou no caixa.");
  assert.equal(v.indicadores[2].valor, "R$ 64.107");
  assert.match(
    v.indicadores[2].apoio,
    /Entram no faturamento de outubro, novembro e dezembro$/,
  );
  assert.deepEqual(quantidades(v), [0, 0, 0, 0]);
});

test("atendimento de hoje é pendente “hoje”, não “há 0 dias”", () => {
  const v = ver(SEM_REGISTROS, [consulta({ data: hoje, pago: false })]);
  assert.match(v.listas.todos[0].resumo, /^1 pagamento pendente hoje\./);
});

test("AC-27: o que estava salvo volta igual, e o resto é ignorado", () => {
  const registros = pagar(
    alternarCobrancaPessoal(SEM_REGISTROS, "Paciente 040", hoje).registros,
    [abertos[0]],
  );
  assert.deepEqual(lerRegistros(JSON.stringify(registros)), registros);
  for (const ruim of [null, "", "{", "[]", "null", '{"pagamentos":3}']) {
    assert.deepEqual(lerRegistros(ruim), SEM_REGISTROS);
  }
  // O formato da primeira versão do site e valores adulterados.
  const misturado = {
    pagamentos: {
      c1: "Pix",
      c2: [{ forma: "Fiado", parcelas: 1 }],
      c3: [{ forma: "Pix", parcelas: 99 }],
      c4: [],
      c5: [{ forma: "Pix", parcelas: 1 }],
    },
    situacoes: { a: "segunda", b: 1, c: "pessoal" },
    historico: { a: [{ hora: "21h40", texto: "Antigo" }] },
  };
  assert.deepEqual(lerRegistros(JSON.stringify(misturado)), {
    pagamentos: { c5: [{ forma: "Pix", parcelas: 1 }] },
    situacoes: { c: "pessoal" },
    historico: {},
  });
});
