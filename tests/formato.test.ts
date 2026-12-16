import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dataCurta,
  diaDaSemana,
  diaMes,
  dinheiro,
  dinheiroCurto,
  porcentagem,
} from "../src/lib/formato.ts";
import { semNbsp } from "./apoio.ts";

test("AC-12: dinheiro no formato brasileiro", () => {
  assert.equal(semNbsp(dinheiro(1290)), "R$ 1.290");
  assert.equal(semNbsp(dinheiro(153910.5)), "R$ 153.910,50");
  assert.equal(semNbsp(dinheiro(1484.026)), "R$ 1.484,03");
  assert.equal(semNbsp(dinheiro(0)), "R$ 0");
});

test("AC-12: valores resumidos em mil", () => {
  assert.equal(semNbsp(dinheiroCurto(56393)), "R$ 56,4 mil");
  assert.equal(semNbsp(dinheiroCurto(166000)), "R$ 166 mil");
  assert.equal(semNbsp(dinheiroCurto(890)), "R$ 890");
});

test("AC-12: porcentagem com vírgula, uma casa abaixo de 10%", () => {
  assert.equal(porcentagem(0.2123), "21%");
  assert.equal(porcentagem(-0.0649), "6,5%");
});

test("AC-12: data como dia/mês", () => {
  assert.equal(diaMes("2026-12-11"), "11/12");
  assert.equal(dataCurta("2026-12-11"), "11/12/26");
});

test("AC-12: o dia da semana sai do dado, sem depender de fuso", () => {
  assert.equal(diaDaSemana("2026-12-11"), "sexta");
  assert.equal(diaDaSemana("2026-12-12"), "sábado");
});
