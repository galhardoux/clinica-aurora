import assert from "node:assert/strict";
import { test } from "node:test";
import { resumirMes, somar } from "../src/lib/metricas.ts";
import {
  aplicarPagamentos,
  comConsultaMarcada,
  comMaisDe30Dias,
  estaEmAberto,
  idadeDaDivida,
  pacientesEmAberto,
} from "../src/lib/receber.ts";
import { base, consulta } from "./apoio.ts";

const { consultas, hoje } = base;
const abertos = consultas.filter(estaEmAberto);
const pacientes = pacientesEmAberto(consultas, hoje);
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
  const fila = comConsultaMarcada(pacientes);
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

test("mais de 30 dias: 29 atendimentos e 26 pacientes", () => {
  assert.equal(comMaisDe30Dias(pacientes).length, 26);
  const faixas = idadeDaDivida(consultas, hoje);
  const antigas = faixas.slice(2);
  assert.equal(
    antigas.reduce((t, f) => t + f.atendimentos, 0),
    29,
  );
  assert.equal(
    antigas.reduce((t, f) => t + f.valor, 0),
    41314,
  );
});

test("idade da dívida soma o total e a maior faixa é de 31 a 60 dias", () => {
  const faixas = idadeDaDivida(consultas, hoje);
  assert.equal(
    faixas.reduce((t, f) => t + f.valor, 0),
    64107,
  );
  const maior = [...faixas].sort((a, b) => b.valor - a.valor)[0];
  assert.equal(maior.rotulo, "31 a 60 dias");
});

test("as faixas de idade não têm buraco nem sobreposição", () => {
  const faixaDe = (data: string) =>
    idadeDaDivida([consulta({ data, pago: false })], hoje).find(
      (f) => f.atendimentos === 1,
    )?.rotulo;
  assert.equal(faixaDe("2026-12-11"), "0 a 15 dias");
  assert.equal(faixaDe("2026-11-26"), "0 a 15 dias");
  assert.equal(faixaDe("2026-11-25"), "16 a 30 dias");
  assert.equal(faixaDe("2026-11-11"), "16 a 30 dias");
  assert.equal(faixaDe("2026-11-10"), "31 a 60 dias");
  assert.equal(faixaDe("2026-10-12"), "31 a 60 dias");
  assert.equal(faixaDe("2026-10-11"), "Mais de 60 dias");
});

test("falta, cancelamento e avaliação a R$ 0 não viram dívida", () => {
  assert.equal(estaEmAberto(consulta({ status: "faltou", pago: false })), false);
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
  const depois = aplicarPagamentos(consultas, { [item.id]: "Pix" });
  assert.equal(fatDe(depois, "2026-10"), 153910.5 + 1290);
  assert.equal(fatDe(depois, "2026-11"), fatDe(consultas, "2026-11"));
  assert.equal(fatDe(depois, "2026-12"), fatDe(consultas, "2026-12"));
  assert.equal(somar(depois.filter(estaEmAberto)), 64107 - 1290);
});

test("AC-19: sem o pagamento registrado, tudo volta ao que era", () => {
  const copia = structuredClone(consultas);
  aplicarPagamentos(consultas, { [abertos[0].id]: "Dinheiro" });
  assert.deepEqual(consultas, copia);
  assert.deepEqual(aplicarPagamentos(consultas, {}), copia);
});

test("AC-20: receber tudo tira a paciente da fila", () => {
  const p = pacientes.find((x) => x.itens.length === 3)!;
  const pagos = Object.fromEntries(p.itens.map((i) => [i.id, "Pix" as const]));
  const depois = pacientesEmAberto(aplicarPagamentos(consultas, pagos), hoje);
  assert.equal(depois.length, 33);
  assert.ok(!depois.some((x) => x.paciente === p.paciente));
});

test("AC-09 e AC-23: com tudo recebido, não sobra nada em aberto", () => {
  const todos = Object.fromEntries(abertos.map((c) => [c.id, "Pix" as const]));
  const depois = aplicarPagamentos(consultas, todos);
  assert.deepEqual(pacientesEmAberto(depois, hoje), []);
  assert.ok(idadeDaDivida(depois, hoje).every((f) => f.valor === 0));
});

test("pagamento de algo que não está em aberto é ignorado", () => {
  const falta = consulta({ status: "faltou", pago: false });
  assert.deepEqual(aplicarPagamentos([falta], { [falta.id]: "Pix" }), [falta]);
});
