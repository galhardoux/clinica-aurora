import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { semNbsp } from "../apoio.ts";
import {
  anteriorDe,
  devidos,
  doMes,
  MESES,
  mil,
  NINGUEM,
  pontos,
  projecaoDeDezembro,
  reais,
  reaisCurto,
  resumoDaDivida,
  type Pagos,
} from "../conferencia.ts";
import { abrirNavegador, type Pagina } from "./navegador.ts";

let p: Pagina;
let fechar = async () => {};

before(async () => {
  ({ pagina: p, fechar } = await abrirNavegador());
});
after(() => fechar());

const LARGURAS = [320, 375, 768, 1024, 1280, 1366, 1440, 1920];
const NO_PIX = [{ forma: "Pix", parcelas: 1 }];

/** O registro que o próprio app grava, para abrir a tela com tudo recebido. */
const tudoPago = {
  pagamentos: Object.fromEntries(devidos().map((c) => [c.id, NO_PIX])),
  situacoes: {},
  historico: {},
};

type Estado = {
  nome: string;
  rota: string;
  agir?: () => Promise<unknown>;
  registros?: object;
};
const ESTADOS: Estado[] = [
  { nome: "início", rota: "/" },
  { nome: "menu alternado", rota: "/", agir: () => p.clicar("Menu") },
  {
    nome: "início com aviso",
    rota: "/",
    agir: () => p.clicar("Ver quem remarcar"),
  },
  { nome: "início com tudo recebido", rota: "/", registros: tudoPago },
  {
    nome: "início em novembro",
    rota: "/",
    agir: () => p.clicar("Ver novembro"),
  },
  {
    nome: "início em outubro, sem mês anterior",
    rota: "/",
    agir: () => irPara("Outubro"),
  },
  { nome: "lista", rota: "/a-receber" },
  {
    nome: "pagamento combinado",
    rota: "/a-receber",
    async agir() {
      for (const botao of [
        "Todos (",
        "Paciente 036",
        "Receber tudo",
        "Pix",
        "Cartão de crédito",
        "Dinheiro",
      ])
        await p.clicar(botao);
    },
  },
  {
    nome: "cobrança pessoal",
    rota: "/a-receber",
    agir: () => p.clicar("Cobrar pessoalmente"),
  },
  {
    nome: "filtro vazio",
    rota: "/a-receber",
    agir: () => p.clicar("Cobrar pessoalmente (0)"),
  },
  { nome: "nada a receber", rota: "/a-receber", registros: tudoPago },
];

/** Anda pela navegação até o mês, como uma pessoa faria a partir de dezembro. */
async function irPara(mes: string) {
  for (const anterior of ["Novembro", "Outubro"]) {
    if (mes === "Dezembro") return;
    await p.clicar(`Ver ${anterior.toLowerCase()}`);
    if (mes === anterior) return;
  }
}

async function abrir({ rota, agir, registros }: Estado) {
  await p.abrir(rota, registros);
  await agir?.();
}

/** Texto visível, sem o que só o leitor de tela recebe. */
const textos = async (seletor: string) =>
  semNbsp(
    await p.rodar<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(seletor)})].map((e) => {
        const ocultos = [...e.querySelectorAll(".sr-only")];
        ocultos.forEach((o) => (o.hidden = true));
        const texto = e.innerText.replace(/[ \\n\\t]+/g, " ").trim();
        ocultos.forEach((o) => (o.hidden = false));
        return texto;
      })`,
    ),
  );

const DEFEITOS = `(() => {
  const achados = [];
  const largura = innerWidth;
  const sobra = document.documentElement.scrollWidth - largura;
  if (sobra > 0) achados.push("rolagem horizontal de " + sobra + " px");
  // Com o menu recolhido, os nomes ficam cortados de propósito.
  const visiveis = [...document.querySelectorAll("body *")].filter(
    (e) => e.checkVisibility({ visibilityProperty: true }) &&
      !e.closest(".sr-only, script, nav[data-recolhido], #recharts_measurement_span"));
  const nome = (e) => e.tagName.toLowerCase() + " “" + e.textContent.trim().slice(0, 30) + "”";
  for (const e of visiveis) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > largura + 1 || r.left < -1) achados.push("fora da tela: " + nome(e));
    const x = getComputedStyle(e).overflowX;
    if (x !== "visible" && e.scrollWidth > e.clientWidth + 1) achados.push("cortado: " + nome(e));
    if (e.matches("a, button, select, input") && (r.height < 40 || r.width < 44))
      achados.push("alvo de " + Math.round(r.width) + "x" + Math.round(r.height) + ": " + nome(e));
    const desenho = e.matches("text") && e.closest(".recharts-surface").getBoundingClientRect();
    if (desenho && (r.left < desenho.left - 1 || r.right > desenho.right + 1 || r.top < desenho.top - 1 || r.bottom > desenho.bottom + 1))
      achados.push("fora do gráfico: " + nome(e));
  }
  // Dois textos desenhados um em cima do outro.
  const cabecalho = document.querySelector("header").getBoundingClientRect().bottom;
  const folhas = visiveis
    .filter((e) => !e.closest(".fixed, [inert], option"))
    .flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).flatMap((n) => {
      const f = document.createRange(); f.selectNodeContents(n);
      const rolavel = e.closest(".overflow-y-auto:not(main)")?.getBoundingClientRect();
      // O que rolou para baixo do cabeçalho ou para fora da lista não aparece.
      const topo = e.closest("main") ? cabecalho : 0;
      return [...f.getClientRects()]
        .filter((r) => r.top >= topo && (!rolavel || r.bottom <= rolavel.bottom))
        .map((r) => ({ r, t: n.data.trim() }));
    }));
  for (let i = 0; i < folhas.length; i++) for (let j = i + 1; j < folhas.length; j++) {
    const a = folhas[i], b = folhas[j];
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
    const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 2 && y > Math.min(a.r.height, b.r.height) / 2)
      achados.push("sobreposto: " + a.t.slice(0, 25) + " / " + b.t.slice(0, 25));
  }
  return [...new Set(achados)];
})()`;

for (const largura of LARGURAS) {
  test(`${largura} px: nada corta, sobrepõe, vaza ou fica pequeno para o toque`, async () => {
    await p.tamanho(largura, largura < 500 ? 740 : 900);
    for (const estado of ESTADOS) {
      await abrir(estado);
      assert.deepEqual(await p.rodar(DEFEITOS), [], estado.nome);
    }
  });
}

test("WCAG 2.2 AA: nenhuma violação automática em nenhum estado", async () => {
  for (const largura of [1440, 375]) {
    await p.tamanho(largura);
    for (const estado of ESTADOS) {
      await abrir(estado);
      const { violacoes } = await p.axe();
      assert.deepEqual(violacoes, [], `${estado.nome} em ${largura} px`);
    }
  }
});

test("WCAG 2.4.7 e 2.4.11: todo foco de teclado é visível e nada o cobre", async () => {
  for (const largura of [1440, 375]) {
    await p.tamanho(largura);
    for (const estado of ESTADOS.filter((e) => !e.registros)) {
      await abrir(estado);
      await p.rodar("document.activeElement.blur()");
      const nomes: string[] = [];
      while (nomes.length < 90) {
        await p.tecla("Tab");
        const foco = await p.rodar<{
          fim?: boolean;
          nome: string;
          ok: boolean;
        }>(
          `(async () => {
            await new Promise((r) => requestAnimationFrame(r));
            const e = document.activeElement;
            if (e === document.body) return { fim: true };
            const r = e.getBoundingClientRect();
            const s = getComputedStyle(e.matches("label input") ? e.closest("label") : e);
            const meio = document.elementFromPoint(r.x + r.width / 2, Math.min(innerHeight - 1, r.y + r.height / 2));
            return {
              nome: e.ariaLabel ?? e.textContent,
              ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) >= 2 &&
                r.top >= 0 && r.top < innerHeight && !!meio && (e.contains(meio) || meio.contains(e)),
            };
          })()`,
        );
        if (foco.fim) break;
        nomes.push(foco.nome);
        assert.ok(foco.ok, `${estado.nome}: foco ruim em “${foco.nome}”`);
      }
      assert.ok(
        nomes.length >= 6 && nomes.length < 90,
        `${estado.nome}: ${nomes.join(" > ")}`,
      );
    }
  }
});

const ESPACAR = `document.head.insertAdjacentHTML("beforeend",
  "<style>*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}</style>")`;

for (const largura of [1440, 375]) {
  test(`WCAG 1.4.12: aguenta o espaçamento de texto maior em ${largura} px`, async () => {
    await p.tamanho(largura);
    for (const estado of ESTADOS) {
      await abrir(estado);
      await p.rodar(ESPACAR);
      await p.assentar();
      assert.deepEqual(await p.rodar(DEFEITOS), [], estado.nome);
    }
  });
}

test("WCAG 1.4.10: zoom de 400% em 1440 px não pede rolagem lateral", async () => {
  await p.tamanho(360, 225);
  for (const estado of ESTADOS) {
    await abrir(estado);
    assert.deepEqual(await p.rodar(DEFEITOS), [], estado.nome);
  }
});

const linhasDaTabela = async (indice: number) =>
  (
    await p.rodar<string[][]>(
      `[...document.querySelectorAll("main table")[${indice}].querySelectorAll("tbody tr")]
        .map((tr) => [...tr.children].map((c) => c.textContent))`,
    )
  ).map((linha) => semNbsp(linha));

/** Largura ou altura das barras, na ordem em que o gráfico as desenha. */
const barras = (grafico: number, medida: "width" | "height") =>
  p.rodar<number[]>(
    `[...document.querySelectorAll(".recharts-wrapper")[${grafico}].querySelectorAll(".recharts-bar-rectangle")]
      .map((g) => g.querySelector("rect, path")?.getBoundingClientRect().${medida} ?? 0)`,
  );

function mesmaProporcao(medidas: number[], valores: number[], onde: string) {
  const escala = Math.max(...medidas) / Math.max(...valores);
  medidas.forEach((m, i) =>
    assert.ok(
      Math.abs(m - valores[i] * escala) <= 2,
      `${onde} ${i}: ${m} px para ${valores[i]}`,
    ),
  );
}

async function conferirPaginaInicial(
  pagos: Pagos,
  mes: (typeof MESES)[number] = "2026-12",
) {
  const atual = doMes(mes, pagos);
  const antes = anteriorDe(mes, pagos);
  const [faturamento, atendimentos, medio] = await textos("main div:has(> h2)");
  for (const [texto, valor, anterior, mostrar] of [
    [faturamento, atual.faturamento, antes?.faturamento, reaisCurto],
    [atendimentos, atual.realizados, antes?.realizados, String],
    [medio, atual.valorMedio, antes?.valorMedio, null],
  ] as const) {
    if (mostrar) assert.ok(texto.includes(` ${mostrar(valor)} `), texto);
    assert.ok(
      texto.includes(
        anterior === undefined ? "Sem valores de" : pontos(valor, anterior),
      ),
      texto,
    );
  }

  const aReceber = (await textos("section[aria-labelledby=a-receber]"))[0];
  assert.ok(
    aReceber.includes(reaisCurto(resumoDaDivida(pagos).total)),
    aReceber,
  );

  const canais = await linhasDaTabela(0);
  for (const [nome, agora, anterior, variacao] of canais) {
    assert.equal(agora, reais(atual.porCanal[nome]));
    if (!antes) {
      assert.equal(anterior, undefined);
      continue;
    }
    assert.equal(anterior, reais(antes.porCanal[nome]));
    assert.ok(
      variacao.endsWith(pontos(atual.porCanal[nome], antes.porCanal[nome])),
      `${nome}: ${variacao}`,
    );
  }
  mesmaProporcao(
    await barras(0, "width"),
    [atual, ...(antes ? [antes] : [])].flatMap((m) =>
      canais.map(([nome]) => m.porCanal[nome]),
    ),
    "canal",
  );

  const doGrafico = MESES.map((m) => doMes(m, pagos).faturamento);
  const meses = await linhasDaTabela(1);
  assert.deepEqual(
    meses.map(([, valor]) => valor),
    doGrafico.map(reais),
  );
  const previsto = projecaoDeDezembro(pagos) - doGrafico[2];
  const alturas = await barras(1, "height");
  mesmaProporcao(
    [...alturas.slice(0, 3), alturas.at(-1)!],
    [...doGrafico, previsto],
    "mês",
  );
  const noGrafico = (await textos(".recharts-wrapper"))[1] ?? "";
  for (const valor of doGrafico) assert.ok(noGrafico.includes(mil(valor)));
}

test("os números e as barras na tela batem com a segunda conta", async () => {
  await p.tamanho(1440);
  await p.abrir("/");
  await conferirPaginaInicial(NINGUEM);
  await p.clicar("Ver novembro");
  await conferirPaginaInicial(NINGUEM, "2026-11");
  await p.clicar("Ver outubro");
  await conferirPaginaInicial(NINGUEM, "2026-10");

  await p.abrir("/a-receber");
  const certo = resumoDaDivida();
  const [consulta, antigos] = await textos("main div:has(> h2)");
  assert.ok(consulta.includes(reaisCurto(certo.comConsulta.total)));
  assert.ok(antigos.includes(reaisCurto(certo.antigos.total)));
  await p.clicar("Todos (");
  const linhas = await textos("[aria-label=Pacientes] button");
  assert.equal(linhas.length, certo.pacientes);
  for (const l of linhas) {
    const nome = l.slice(0, 12);
    assert.ok(
      l.startsWith(`${nome} ${reais(certo.porPaciente.get(nome)!)} `),
      l,
    );
  }
});

const status = async () =>
  semNbsp(
    await p.rodar<string>(
      `document.querySelector("[role=status]").textContent`,
    ),
  );
const focado = () =>
  p.rodar<string>(
    "document.activeElement.ariaLabel ?? document.activeElement.textContent",
  );
async function ate(texto: string) {
  for (let i = 0; i < 90; i++) {
    if ((await focado()).startsWith(texto)) return;
    await p.tecla("Tab");
  }
  assert.fail(`o Tab não chegou em ${texto}`);
}

test("só com o teclado: pagamento combinado, ver nas duas telas e desfazer", async () => {
  await p.tamanho(1440);
  await p.abrir("/a-receber");
  await ate("Paciente 036");
  await p.tecla("Enter");
  await ate("Receber tudo");
  await p.tecla("Enter");
  assert.equal(await focado(), "Pix");
  await ate("Cancelar");
  await p.tecla("Enter");
  assert.match(await focado(), /^Receber tudo/);
  await p.tecla("Enter");
  await p.tecla("Enter");
  await ate("Cartão de crédito");
  await p.tecla("Enter");
  await ate("Registrar");
  await p.tecla("Enter");
  assert.equal(await focado(), "Paciente 036");
  assert.match(await status(), /^R\$ 5\.070 recebidos\./);

  const pagos = new Set(
    devidos()
      .filter((c) => c.paciente === "Paciente 036")
      .map((c) => c.id),
  );
  assert.equal(pagos.size, 3);
  const total = reaisCurto(resumoDaDivida(pagos).total);
  assert.ok((await textos("h1"))[0].startsWith(total));
  const [historico] = await textos("main section ul:last-of-type li");
  assert.ok(historico, "o histórico mostra o pagamento");

  // Ir para a outra tela pelo menu, conferir e desfazer de lá.
  await p.clicar("Página inicial");
  await p.rodar(`new Promise((r) => setTimeout(r, 600))`);
  await conferirPaginaInicial(pagos);
  await p.clicar("Desfazer");
  assert.equal(await status(), "Ação desfeita.");
  await conferirPaginaInicial(NINGUEM);
});

test("o campo de parcelas abre, gira a seta, escolhe e fecha com Esc", async () => {
  const campo = () =>
    p.rodar(`(() => {
      const e = document.querySelector("select");
      const seta = getComputedStyle(e.nextElementSibling).rotate;
      return [e.matches(":open") ? "aberto" : "fechado", seta === "180deg" ? "seta para baixo" : "seta para cima", e.selectedOptions[0].text.split(" ")[0]];
    })()`);

  for (const largura of [1440, 320]) {
    await p.tamanho(largura);
    await p.abrir("/a-receber");
    await p.clicar("Marcar como recebido");
    await p.clicar("Cartão de crédito");
    assert.deepEqual(await campo(), ["fechado", "seta para baixo", "À"]);
    await p.pressionar("select");
    assert.deepEqual(await campo(), ["aberto", "seta para cima", "À"]);
    assert.deepEqual(await p.rodar(DEFEITOS), [], `aberto em ${largura} px`);
    await p.pressionar("option:nth-child(3)");
    assert.deepEqual(await campo(), ["fechado", "seta para baixo", "3x"]);
    await p.pressionar("select");
    await p.tecla("Escape");
    await p.assentar();
    assert.deepEqual(await campo(), ["fechado", "seta para baixo", "3x"]);
  }
});

test("navegação entre meses: teclado, limites, dívida igual e mês guardado", async () => {
  const mes = async () => (await textos("[aria-label='Mês exibido'] p"))[0];
  const titulo = async () => (await textos("h1"))[0];
  const divida = async () =>
    (await textos("section[aria-labelledby=a-receber]"))[0];

  await p.tamanho(1440);
  await p.abrir("/");
  const inicial = [await titulo(), await divida()];
  assert.equal(await mes(), "Dezembro de 2026");

  await ate("Ver novembro");
  await p.tecla("Enter");
  await p.assentar();
  assert.equal(await mes(), "Novembro de 2026");
  assert.match(await titulo(), /^Novembro fechou/);
  await p.tecla("Enter");
  await p.assentar();
  assert.equal(await mes(), "Outubro de 2026");
  assert.equal(await divida(), inicial[1]);

  // No primeiro mês, o botão não leva a lugar nenhum e o foco fica nele.
  assert.equal(await focado(), "Sem mês anterior");
  await p.tecla("Enter");
  await p.assentar();
  assert.equal(await mes(), "Outubro de 2026");

  // No centro do cabeçalho, em qualquer largura. Em A receber, não aparece.
  for (const largura of [320, 768, 1024, 1440]) {
    await p.tamanho(largura);
    await p.assentar();
    const [centro, dentro] = await p.rodar<[number, boolean]>(`(() => {
      const e = document.querySelector("header [aria-label='Mês exibido']");
      const r = e.getBoundingClientRect();
      const c = document.querySelector("header").getBoundingClientRect();
      return [r.x + r.width / 2, r.top >= c.top && r.bottom <= c.bottom];
    })()`);
    assert.ok(Math.abs(centro - largura / 2) <= 1, `${largura} px: ${centro}`);
    assert.ok(dentro, `${largura} px: dentro do cabeçalho`);
  }

  // Ir até A receber e voltar não perde o mês.
  await p.clicar("Ver lista de cobrança");
  await p.rodar(`new Promise((r) => setTimeout(r, 600))`);
  assert.equal(await p.rodar("location.pathname"), "/a-receber");
  assert.equal(await mes(), undefined);
  await p.clicar("Página inicial");
  await p.rodar(`new Promise((r) => setTimeout(r, 600))`);
  assert.equal(await mes(), "Outubro de 2026");

  await p.clicar("Ver novembro");
  await p.clicar("Ver dezembro");
  assert.deepEqual([await titulo(), await divida()], inicial);
});

test("os registros continuam lá ao recarregar a página", async () => {
  const [um] = devidos();
  await p.abrir("/a-receber", {
    pagamentos: { [um.id]: NO_PIX },
    situacoes: {},
    historico: {},
  });
  const total = reaisCurto(resumoDaDivida(new Set([um.id])).total);
  assert.ok((await textos("h1"))[0].startsWith(total));
});

test("os módulos que ainda não existem avisam em vez de falhar", async () => {
  await p.tamanho(1440);
  await p.abrir("/");
  for (const [botao, modulo] of [
    ["Agenda", "Agenda"],
    ["Canais de divulgação", "Canais de divulgação"],
    ["Ver quem remarcar", "Faltas e cancelamentos"],
    ["Ver avaliações", "Avaliações"],
    ["Notificações", "Notificações"],
  ]) {
    await p.clicar(botao);
    assert.equal(
      await status(),
      `O módulo ${modulo} será construído em breve.`,
    );
  }
  assert.equal(await p.rodar("location.pathname"), "/");
});

test("cada tela tem o seu título na aba", async () => {
  for (const [rota, titulo] of [
    ["/", "Página inicial · Clínica Aurora"],
    ["/a-receber", "A receber · Clínica Aurora"],
  ]) {
    await p.abrir(rota);
    assert.equal(await p.rodar("document.title"), titulo);
  }
});

test("em telas estreitas, o menu abre por cima, fecha com Esc e devolve o foco", async () => {
  await p.tamanho(375, 740);
  await p.abrir("/");
  const aberto = () =>
    p.rodar<boolean>(
      `document.querySelector("#menu").checkVisibility({ visibilityProperty: true })`,
    );
  assert.equal(await aberto(), false);
  await p.clicar("Menu");
  assert.equal(await aberto(), true);
  assert.equal(await p.rodar("document.querySelector('main').inert"), true);
  await p.tecla("Escape");
  await p.assentar();
  assert.equal(await aberto(), false);
  assert.equal(await focado(), "Menu");
  await p.clicar("Menu");
  await p.clicar("A receber");
  await p.rodar(`new Promise((r) => setTimeout(r, 600))`);
  assert.equal(await p.rodar("location.pathname"), "/a-receber");
  assert.equal(await aberto(), false);
});

test("as dicas e os cartões dos gráficos abrem com o mouse e fecham com Esc", async () => {
  await p.tamanho(1440);
  await p.abrir("/");
  await p.apontar("[aria-label=Notificações]");
  await p.rodar(`new Promise((r) => setTimeout(r, 450))`);
  const dica = `[...document.body.children].some((e) => e.matches("span[aria-hidden]") && e.textContent === "Notificações")`;
  assert.equal(await p.rodar(dica), true);
  await p.tecla("Escape");
  await p.assentar();
  assert.equal(await p.rodar(dica), false);

  const cartao = async () =>
    (await textos(".recharts-tooltip-wrapper")).join(" ");
  await p.apontar(".recharts-bar-rectangle");
  assert.match(
    await cartao(),
    /^\S.* Dezembro R\$ [\d.,]+ Novembro R\$ [\d.,]+ Diferença [+−]R\$ [\d.,]+/,
  );
  await p.tecla("Escape");
  await p.assentar();
  assert.equal((await cartao()).trim(), "");
  assert.equal(await p.rodar("document.querySelectorAll('[title]').length"), 0);
});

test("as páginas saem com os cabeçalhos de segurança", async () => {
  for (const rota of ["/", "/a-receber"]) {
    const cabecalhos = await p.rodar<Record<string, string>>(
      `fetch("${rota}").then((r) => Object.fromEntries(r.headers))`,
    );
    const politica = cabecalhos["content-security-policy"];
    assert.match(politica, /default-src 'self'/);
    assert.match(politica, /frame-ancestors 'none'/);
    assert.doesNotMatch(politica, /unsafe-eval/);
    assert.equal(cabecalhos["x-frame-options"], "DENY");
    assert.equal(cabecalhos["x-content-type-options"], "nosniff");
    assert.equal(cabecalhos["x-powered-by"], undefined);
  }
});

test("nenhum erro ou aviso no console durante os testes", () => {
  assert.deepEqual(p.problemas, []);
});
