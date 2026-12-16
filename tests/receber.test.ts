import assert from "node:assert/strict";
import { test } from "node:test";
import { resumirMes, somar } from "../src/lib/metricas.ts";
import {
  aplicarPagamentos,
  deveHaMaisDe30Dias,
  estaEmAberto,
  pacientesEmAberto,
  porUrgencia,
  temConsultaMarcada,
  type FormaUsada,
} from "../src/lib/receber.ts";
import { base, consulta } from "./apoio.ts";

const { consultas, hoje } = base;
const abertos = consultas.filter(estaEmAberto);
const pacientes = pacientesEmAberto(consultas, hoje);
const PIX: FormaUsada[] = [{ forma: "Pix", parcelas: 1 }];
const fatDe = (lista: typeof consultas, mes: string) =>
  resumirMes(lista, mes, hoje).atual.faturamento;

test("AC-13: 42 atendimentos de 34 pacientes, R$ 64.107 em aberto", () => {
  assert.equal(abertos.length, 42);
  assert.equal(pacientes.length, 34);
  assert.equal(somar(abertos), 64107);
  assert.equal(
    pacientes.reduce((t, p) => t + p.total, 0),
    64107,
  );
});

test("AC-05 e AC-13: 19 pacientes com consulta marcada, da mais próxima", () => {
  const fila = pacientes.filter(temConsultaMarcada).sort(porUrgencia);
  assert.equal(fila.length, 19);
  assert.equal(fila.flatMap((p) => p.itens).length, 24);
  assert.equal(
    fila.reduce((t, p) => t + p.total, 0),
    36696.5,
  );
  const datas = fila.map((p) => p.proximaConsulta!.data);
  assert.deepEqual(datas, [...datas].sort());
  assert.ok(datas.every((d) => d >= hoje));
});

test("mais de 30 dias: 26 pacientes, e 30 dias exatos não contam", () => {
  assert.equal(pacientes.filter(deveHaMaisDe30Dias).length, 26);
  const deve = (data: string) =>
    pacientesEmAberto([consulta({ data, pago: false })], hoje).some(
      deveHaMaisDe30Dias,
    );
  assert.equal(deve("2026-11-11"), false);
  assert.equal(deve("2026-11-10"), true);
});

test("ordem: consulta mais próxima, depois pendência mais antiga, depois valor", () => {
  const deve = (paciente: string, data: string, valor = 100) =>
    consulta({ paciente, data, valor, pago: false });
  const volta = (paciente: string, data: string, hora = "10:00") =>
    consulta({ paciente, data, hora, status: "agendada", pago: false });
  const lista = [
    deve("recente", "2026-12-01"),
    deve("antiga menor", "2026-10-01", 50),
    deve("antiga maior", "2026-10-01", 900),
    deve("volta depois", "2026-10-01"),
    volta("volta depois", "2026-12-20"),
    deve("volta à tarde", "2026-12-02"),
    volta("volta à tarde", "2026-12-14", "15:00"),
    deve("volta cedo menor", "2026-12-02", 50),
    volta("volta cedo menor", "2026-12-14", "09:00"),
    deve("volta cedo maior", "2026-12-03", 70),
    volta("volta cedo maior", "2026-12-14", "09:00"),
  ];
  assert.deepEqual(
    pacientesEmAberto(lista, hoje)
      .sort(porUrgencia)
      .map((p) => p.paciente),
    [
      "volta cedo maior",
      "volta cedo menor",
      "volta à tarde",
      "volta depois",
      "antiga maior",
      "antiga menor",
      "recente",
    ],
  );
});

test("falta, cancelamento e avaliação a R$ 0 não viram dívida", () => {
  assert.equal(
    estaEmAberto(consulta({ status: "faltou", pago: false })),
    false,
  );
  assert.equal(
    estaEmAberto(consulta({ status: "cancelada", pago: false })),
    false,
  );
  assert.equal(estaEmAberto(consulta({ valor: 0, pago: false })), false);
  assert.equal(estaEmAberto(consulta({ pago: false })), true);
});

test("consulta cancelada não conta como próxima consulta", () => {
  const [p] = pacientesEmAberto(
    [
      consulta({ pago: false }),
      consulta({ data: "2026-12-14", status: "cancelada", pago: false }),
      consulta({ data: "2026-12-18", status: "agendada", pago: false }),
    ],
    hoje,
  );
  assert.equal(p.proximaConsulta?.data, "2026-12-18");
});

test("AC-18: pagamento entra no mês do atendimento, não no de hoje", () => {
  const item = abertos.find(
    (c) => c.valor === 1290 && c.data.startsWith("2026-10"),
  )!;
  const depois = aplicarPagamentos(consultas, { [item.id]: PIX });
  assert.equal(fatDe(depois, "2026-10"), 153910.5 + 1290);
  assert.equal(fatDe(depois, "2026-11"), fatDe(consultas, "2026-11"));
  assert.equal(fatDe(depois, "2026-12"), fatDe(consultas, "2026-12"));
  assert.equal(somar(depois.filter(estaEmAberto)), 64107 - 1290);
});

test("AC-19: sem o pagamento registrado, tudo volta ao que era", () => {
  const copia = structuredClone(consultas);
  aplicarPagamentos(consultas, { [abertos[0].id]: PIX });
  assert.deepEqual(consultas, copia);
  assert.deepEqual(aplicarPagamentos(consultas, {}), copia);
});

test("AC-20: receber tudo tira a paciente da fila", () => {
  const p = pacientes.find((x) => x.itens.length === 3)!;
  const pagos = Object.fromEntries(p.itens.map((i) => [i.id, PIX]));
  const depois = pacientesEmAberto(aplicarPagamentos(consultas, pagos), hoje);
  assert.equal(depois.length, 33);
  assert.ok(!depois.some((x) => x.paciente === p.paciente));
});

test("AC-09 e AC-23: com tudo recebido, não sobra nada em aberto", () => {
  const todos = Object.fromEntries(abertos.map((c) => [c.id, PIX]));
  const depois = aplicarPagamentos(consultas, todos);
  assert.deepEqual(pacientesEmAberto(depois, hoje), []);
});

test("pagamento de algo que não está em aberto é ignorado", () => {
  const falta = consulta({ status: "faltou", pago: false });
  assert.deepEqual(aplicarPagamentos([falta], { [falta.id]: PIX }), [falta]);
});
