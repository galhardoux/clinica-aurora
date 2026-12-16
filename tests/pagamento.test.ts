import assert from "node:assert/strict";
import { test } from "node:test";
import {
  alternarForma,
  conferir,
  descreverPartes,
  digitarValor,
  lerCentavos,
  mudarParcelas,
  opcoesDeParcelas,
  type Parte,
} from "../src/lib/pagamento.ts";
import type { FormaPagamento } from "../src/lib/tipos.ts";
import { semNbsp, sorteio } from "./apoio.ts";

const CREDITO = "Cartão de crédito";
const escolher = (total: number, ...formas: FormaPagamento[]) =>
  formas.reduce<Parte[]>((p, f) => alternarForma(p, f, total), []);
const centavos = (partes: Parte[]) => partes.map((p) => p.centavos);

test("uma forma só leva o total; duas dividem, e o centavo que sobra não se perde", () => {
  assert.deepEqual(centavos(escolher(129001, "Pix")), [129001]);
  assert.deepEqual(centavos(escolher(129001, "Pix", CREDITO)), [64500, 64501]);
  assert.deepEqual(
    centavos(escolher(100, "Pix", CREDITO, "Dinheiro")),
    [33, 33, 34],
  );
});

test("escolher de novo tira a forma e devolve o valor às outras", () => {
  const partes = escolher(1000, "Pix", "Dinheiro", "Pix");
  assert.deepEqual(
    partes.map((p) => [p.forma, p.centavos]),
    [["Dinheiro", 1000]],
  );
});

test("digitar um valor ajusta o outro, e digitar os dois ajusta o mais antigo", () => {
  const um = digitarValor(escolher(1000, "Pix", CREDITO), "Pix", 300, 1000);
  assert.deepEqual(centavos(um), [300, 700]);
  const dois = digitarValor(um, CREDITO, 100, 1000);
  assert.deepEqual(centavos(dois), [900, 100]);
});

test("valor acima do total ou zerado não deixa registrar e explica por quê", () => {
  const passou = conferir(
    digitarValor(escolher(129000, "Pix", CREDITO), "Pix", 139000, 129000),
    129000,
  );
  assert.equal(passou.pronto, false);
  assert.equal(
    semNbsp(passou.texto),
    "Os valores passam R$ 100 do total de R$ 1.290.",
  );
  const zerado = conferir(
    digitarValor(escolher(1000, "Pix", CREDITO), "Pix", 1000, 1000),
    1000,
  );
  assert.equal(zerado.pronto, false);
  assert.equal(zerado.texto, "Informe um valor para cada forma.");
  assert.equal(conferir([], 1000).pronto, false);
});

test("parcelas: cada uma em reais, e a primeira absorve os centavos", () => {
  const partes = mudarParcelas(escolher(10000, CREDITO), CREDITO, 3);
  assert.equal(semNbsp(opcoesDeParcelas(10000)[2].rotulo), "3x de R$ 33,33");
  const { pronto, texto } = conferir(partes, 10000);
  assert.equal(pronto, true);
  assert.equal(
    semNbsp(texto),
    "A 1ª parcela fica em R$ 33,34 por causa dos centavos.",
  );
});

test("o que foi digitado vira centavos, com ponto ou vírgula", () => {
  const casos: [string, number][] = [
    ["1.250,50", 125050],
    ["1250,5", 125050],
    ["1250.50", 125050],
    ["1.250", 125000],
    ["300", 30000],
    ["", 0],
    [",", 0],
  ];
  for (const [texto, certo] of casos) {
    assert.equal(lerCentavos(texto), certo, texto);
  }
});

test("a descrição diz o valor de cada forma só quando o pagamento é combinado", () => {
  assert.equal(descreverPartes(escolher(1000, "Pix")), "Pix");
  assert.equal(
    semNbsp(
      descreverPartes(
        mudarParcelas(escolher(129000, "Pix", CREDITO), CREDITO, 3),
      ),
    ),
    "Pix R$ 645 + Cartão de crédito R$ 645 em 3x",
  );
});

test("em 500 sequências sorteadas, só registra quando a soma é exata", () => {
  const formas: FormaPagamento[] = [
    "Pix",
    CREDITO,
    "Cartão de débito",
    "Dinheiro",
  ];
  for (let semente = 1; semente <= 500; semente++) {
    const sortear = sorteio(semente);
    const total = 1 + sortear(500000);
    let partes: Parte[] = [];
    for (let passo = 0; passo < 12; passo++) {
      const forma = formas[sortear(4)];
      const digita = partes.length > 1 && partes.some((p) => p.forma === forma);
      partes =
        digita && sortear(2)
          ? digitarValor(partes, forma, sortear(total * 2), total)
          : alternarForma(partes, forma, total);
      const soma = partes.reduce((s, p) => s + p.centavos, 0);
      assert.ok(partes.every((p) => p.centavos >= 0));
      assert.ok(!partes.length || soma >= total, "nunca falta dinheiro");
      if (conferir(partes, total).pronto) assert.equal(soma, total);
    }
  }
});
