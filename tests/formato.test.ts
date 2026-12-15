import assert from "node:assert/strict";
import { test } from "node:test";
import {
  diaMes,
  dinheiro,
  dinheiroCurto,
  porcentagem,
} from "../src/lib/formato.ts";

test("AC-12: dinheiro no formato brasileiro", () => {
  assert.equal(dinheiro(1290), "R$ 1.290");
  assert.equal(dinheiro(153910.5), "R$ 153.910,50");
  assert.equal(dinheiro(1484.026), "R$ 1.484,03");
  assert.equal(dinheiro(0), "R$ 0");
});

test("AC-12: valores resumidos em mil", () => {
  assert.equal(dinheiroCurto(56393), "R$ 56,4 mil");
  assert.equal(dinheiroCurto(166000), "R$ 166 mil");
  assert.equal(dinheiroCurto(890), "R$ 890");
});

test("AC-12: porcentagem com vírgula, uma casa abaixo de 10%", () => {
  assert.equal(porcentagem(0.2123), "21%");
  assert.equal(porcentagem(-0.0649), "6,5%");
});

test("AC-12: data como dia/mês", () => {
  assert.equal(diaMes("2026-12-11"), "11/12");
});
