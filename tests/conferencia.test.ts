import assert from "node:assert/strict";
import { test } from "node:test";
import { montarAReceber, type Filtro } from "../src/lib/aReceber.ts";
import { porcentagem } from "../src/lib/formato.ts";
import { aplicarPagamentos } from "../src/lib/receber.ts";
import { alternarForma, FORMAS } from "../src/lib/pagamento.ts";
import {
  lerRegistros,
  registrarPagamento,
  SEM_REGISTROS,
  type Registros,
} from "../src/lib/registros.ts";
import { montarPaginaInicial } from "../src/lib/paginaInicial.ts";
import { base, consulta, semNbsp, sorteio } from "./apoio.ts";
import {
  anteriorDe,
  devidos,
  doMes,
  HOJE,
  mil,
  MESES,
  NINGUEM,
  type Pagos,
  pontos,
  projecaoDeDezembro,
  reais,
  reaisCurto,
  resumoDaDivida,
} from "./conferencia.ts";

const centavos = (v: number) => Math.round(v * 100);

function conferirPaginaInicial(r: Registros, pagos: Pagos) {
  for (const mes of MESES) conferirMes(mes, r, pagos);
}

function conferirMes(mes: string, r: Registros, pagos: Pagos) {
  const v = semNbsp(
    montarPaginaInicial(
      aplicarPagamentos(base.consultas, r.pagamentos),
      HOJE,
      mes,
    ),
  );
  const certo = doMes(mes, pagos);
  const antes = anteriorDe(mes, pagos);
  const [faturamento, realizados, medio] = v.indicadores;

  assert.equal(faturamento.valor, reaisCurto(certo.faturamento));
  assert.equal(realizados.valor, String(certo.realizados));
  assert.equal(medio.valor, reais(Math.round(certo.valorMedio / 100) * 100));
  for (const [indicador, campo] of [
    [faturamento, "faturamento"],
    [realizados, "realizados"],
    [medio, "valorMedio"],
  ] as const) {
    assert.deepEqual(
      indicador.variacao,
      antes && {
        direcao: certo[campo] > antes[campo] ? "alta" : "queda",
        quanto: pontos(certo[campo], antes[campo]),
      },
    );
  }

  const { total, atendimentos, pacientes, antigos } = resumoDaDivida(pagos);
  const doPeriodo = devidos(pagos)
    .filter((c) => mes === "2026-12" || c.data.startsWith(mes))
    .reduce((t, c) => t + centavos(c.valor), 0);
  if (doPeriodo)
    assert.ok(v.atencao?.startsWith(`${reaisCurto(doPeriodo)} de `));
  else assert.equal(v.atencao, null);
  assert.equal(v.aReceber.valor, reaisCurto(total));
  if (total) {
    assert.ok(v.aReceber.linhas[0].startsWith(`${atendimentos} atendimento`));
    assert.ok(v.aReceber.linhas[0].includes(`de ${pacientes} paciente`));
    assert.ok(v.aReceber.linhas[1].startsWith(`${antigos.atendimentos} `));
  }

  let canais = 0;
  for (const c of v.canais.itens) {
    assert.equal(centavos(c.atual), certo.porCanal[c.nome]);
    assert.equal(
      c.anterior === null ? null : centavos(c.anterior),
      antes && antes.porCanal[c.nome],
    );
    canais += centavos(c.atual);
  }
  assert.equal(canais, certo.faturamento, "canais somam o mês");

  v.meses.itens.forEach((m, i) =>
    assert.equal(centavos(m.realizado), doMes(MESES[i], pagos).faturamento),
  );
  const { realizado, previsto } = v.meses.itens[2];
  const projecao = (realizado + previsto) * 100;
  assert.ok(Math.abs(projecao - projecaoDeDezembro(pagos)) < 1);
}

function conferirAReceber(r: Registros, pagos: Pagos) {
  const v = semNbsp(montarAReceber(base.consultas, HOJE, r));
  const certo = resumoDaDivida(pagos);
  const [comConsulta, antigos, recuperado] = v.indicadores;

  if (certo.total)
    assert.ok(v.titulo.startsWith(`${reaisCurto(certo.total)} de `));
  assert.equal(comConsulta.valor, reaisCurto(certo.comConsulta.total));
  assert.equal(antigos.valor, reaisCurto(certo.antigos.total));
  assert.equal(recuperado.valor, reais(resumoDaDivida().total - certo.total));

  const quantos = Object.fromEntries(
    v.filtros.map((f) => [f.filtro, f.quantidade]),
  );
  assert.equal(quantos.consulta, certo.comConsulta.pacientes);
  assert.equal(quantos.mais30, certo.antigos.pacientes);
  assert.equal(quantos.todos, certo.pacientes);

  for (const filtro of ["consulta", "mais30", "todos"] as Filtro[]) {
    const nomes = v.listas[filtro].map((p) => p.paciente);
    assert.equal(
      new Set(nomes).size,
      nomes.length,
      "ninguém aparece duas vezes",
    );
    for (const p of v.listas[filtro]) {
      const deve = certo.porPaciente.get(p.paciente) ?? 0;
      assert.equal(centavos(p.total), deve);
      assert.equal(p.quitado, deve === 0);
      if (deve) assert.ok(p.mensagem.includes(reais(deve)), p.mensagem);
      else assert.equal(p.mensagem, "");
    }
  }
}

test("segunda conta: as duas telas batem com os dados originais", () => {
  conferirPaginaInicial(SEM_REGISTROS, NINGUEM);
  conferirAReceber(SEM_REGISTROS, NINGUEM);
});

test("segunda conta: 60 sequências de pagamentos sorteadas, até zerar a lista", () => {
  for (let semente = 1; semente <= 60; semente++) {
    const sortear = sorteio(semente);
    const pagos = new Set<string>();
    let r = SEM_REGISTROS;
    const passos = semente === 1 ? Infinity : 1 + sortear(12);
    for (let i = 0; i < passos && devidos(pagos).length; i++) {
      const lista = devidos(pagos);
      const um = lista[sortear(lista.length)];
      const itens = sortear(2)
        ? [um]
        : lista.filter((c) => c.paciente === um.paciente);
      const antes = doMes(um.data.slice(0, 7), pagos).faturamento;
      const devido = itens.reduce((t, c) => t + centavos(c.valor), 0);
      const partes = alternarForma([], FORMAS[sortear(4)], devido);
      r = registrarPagamento(r, itens, partes, HOJE).registros;
      itens.forEach((c) => pagos.add(c.id));
      assert.ok(doMes(um.data.slice(0, 7), pagos).faturamento > antes);
      if (semente === 1) conferirAReceber(r, pagos);
    }
    conferirPaginaInicial(r, pagos);
    conferirAReceber(r, pagos);
    // Recarregar a página não pode mudar nenhum número.
    assert.deepEqual(lerRegistros(JSON.stringify(r)), r);
  }
});

test("receber não cria nem perde dinheiro", () => {
  const tudo = (pagos: Pagos) =>
    resumoDaDivida(pagos).total +
    MESES.reduce((t, m) => t + doMes(m, pagos).faturamento, 0);
  const inicio = tudo(NINGUEM);
  const pagos = new Set<string>();
  for (const c of devidos()) {
    pagos.add(c.id);
    assert.equal(tudo(pagos), inicio);
  }
});

test("os dados do desafio não têm registro impossível", () => {
  const { consultas } = base;
  assert.equal(new Set(consultas.map((c) => c.id)).size, consultas.length);
  for (const c of consultas) {
    assert.match(c.data, /^2026-1[0-2]-[0-3]\d$/);
    assert.match(c.hora, /^[0-2]\d:[0-5]\d$/);
    assert.ok(Number.isFinite(c.valor) && c.valor >= 0);
    if (c.pago || c.status === "realizada") assert.ok(c.data <= HOJE);
    if (c.status === "agendada") assert.ok(c.data > HOJE);
    if (c.pago) assert.equal(c.status, "realizada");
  }
});

test("dinheiro nunca mostra R$ 0 negativo, NaN ou infinito em nenhum texto", () => {
  const textos = JSON.stringify([
    ...MESES.map((mes) => montarPaginaInicial(base.consultas, HOJE, mes)),
    montarAReceber(base.consultas, HOJE, SEM_REGISTROS),
    montarPaginaInicial([consulta({ data: "2026-12-02", valor: 0 })], HOJE),
  ]);
  assert.doesNotMatch(textos, /NaN|Infinity|undefined|-0\b|R\$.-/);
});

test("os formatadores da conferência seguem o formato da tela", () => {
  assert.equal(reais(109650), "R$ 1.096,50");
  assert.equal(mil(6410700), "64,1 mil");
  assert.equal(porcentagem(0.2123), "21%");
});
