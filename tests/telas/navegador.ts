import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as esperar } from "node:timers/promises";

/**
 * Abre o app compilado num Chrome (ou Edge) invisível, pelo protocolo de
 * depuração do próprio navegador. Sem dependência nova.
 */

const NAVEGADORES = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

const AXE = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

const portaLivre = () =>
  new Promise<number>((pronto) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => pronto(port));
    });
  });

async function ateResponder(url: string) {
  for (let i = 0; i < 150; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return r;
    } catch {}
    await esperar(200);
  }
  throw new Error(`${url} não respondeu em 30 s`);
}

async function encerrar(processo: ChildProcess) {
  if (processo.exitCode !== null) return;
  const saiu = new Promise((pronto) => processo.once("exit", pronto));
  processo.kill();
  await Promise.race([saiu, esperar(5000)]);
}

export async function abrirNavegador() {
  const executavel = NAVEGADORES.find((n) => n && existsSync(n));
  if (!executavel) {
    throw new Error(
      "Chrome ou Edge não encontrado. Informe o caminho em CHROME.",
    );
  }
  if (!existsSync(".next/BUILD_ID")) {
    throw new Error("Rode `npm run build` antes dos testes de tela.");
  }

  const porta = await portaLivre();
  const portaDoNavegador = await portaLivre();
  const perfil = mkdtempSync(join(tmpdir(), "aurora-telas-"));
  const app = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", String(porta)],
    { stdio: "ignore" },
  );
  const chrome = spawn(
    executavel,
    [
      "--headless=new",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-sync",
      "--hide-scrollbars",
      `--remote-debugging-port=${portaDoNavegador}`,
      `--user-data-dir=${perfil}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const fechar = async () => {
    await Promise.all([encerrar(chrome), encerrar(app)]);
    try {
      rmSync(perfil, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 200,
      });
    } catch {}
  };

  try {
    const origem = `http://localhost:${porta}`;
    await ateResponder(origem);
    const alvos = (await (
      await ateResponder(`http://127.0.0.1:${portaDoNavegador}/json/list`)
    ).json()) as { type: string; webSocketDebuggerUrl: string }[];
    const pagina = alvos.find((a) => a.type === "page")!;
    return {
      pagina: await conectar(pagina.webSocketDebuggerUrl, origem),
      fechar,
    };
  } catch (erro) {
    await fechar();
    throw erro;
  }
}

type Resposta = {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: unknown;
  error?: { message: string };
};

async function conectar(endereco: string, origem: string) {
  const canal = new WebSocket(endereco);
  await new Promise((pronto, falha) => {
    canal.onopen = pronto;
    canal.onerror = falha;
  });

  let id = 0;
  const pedidos = new Map<number, (r: Resposta) => void>();
  /** Erros e avisos que o navegador registrou desde a última leitura. */
  const problemas: string[] = [];
  let aoCarregar = () => {};

  canal.onmessage = ({ data }) => {
    const r = JSON.parse(String(data)) as Resposta;
    if (r.id) {
      pedidos.get(r.id)?.(r);
      pedidos.delete(r.id);
    } else if (r.method === "Page.loadEventFired") {
      aoCarregar();
    } else if (r.method === "Runtime.exceptionThrown") {
      problemas.push(JSON.stringify(r.params).slice(0, 400));
    } else if (
      r.method === "Runtime.consoleAPICalled" &&
      ["error", "warning"].includes(String(r.params?.type))
    ) {
      problemas.push(JSON.stringify(r.params?.args).slice(0, 400));
    } else if (
      r.method === "Log.entryAdded" &&
      (r.params?.entry as { level: string }).level === "error" &&
      // Pedido do navegador quando `abrir` passa pelo icon.svg, não das telas.
      !String((r.params?.entry as { url?: string }).url).endsWith(
        "/favicon.ico",
      )
    ) {
      // Arquivo que não carregou ou conteúdo barrado pela política de segurança.
      problemas.push(JSON.stringify(r.params?.entry).slice(0, 400));
    }
  };

  function enviar<T = unknown>(
    method: string,
    params: object = {},
  ): Promise<T> {
    return new Promise((pronto, falha) => {
      pedidos.set(++id, (r) =>
        r.error
          ? falha(new Error(`${method}: ${r.error.message}`))
          : pronto(r.result as T),
      );
      canal.send(JSON.stringify({ id, method, params }));
    });
  }

  /** Roda o código na página e devolve o resultado. */
  async function rodar<T = unknown>(codigo: string): Promise<T> {
    const r = await enviar<{
      result: { value: T };
      exceptionDetails?: { exception?: { description?: string }; text: string };
    }>("Runtime.evaluate", {
      expression: codigo,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (r.exceptionDetails) {
      throw new Error(
        r.exceptionDetails.exception?.description ?? r.exceptionDetails.text,
      );
    }
    return r.result.value;
  }

  /** Espera a tela parar: animações no fim e um quadro desenhado. */
  const assentar = () =>
    rodar(`(async () => {
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
      await Promise.allSettled(document.getAnimations().map((a) => a.finished));
    })()`);

  async function apontar(seletor: string) {
    const [x, y] = await rodar<number[]>(`(() => {
      const e = document.querySelector(${JSON.stringify(seletor)});
      e.scrollIntoView({ block: "center" });
      const r = e.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    })()`);
    await enviar("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await assentar();
    return [x, y];
  }

  // Com menos movimento, o gráfico já nasce pronto e os testes não dependem de tempo.
  await Promise.all([
    enviar("Page.enable"),
    enviar("Runtime.enable"),
    enviar("Log.enable"),
    enviar("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    }),
  ]);

  return {
    enviar,
    rodar,
    assentar,
    problemas,

    tamanho: (width: number, height = 900) =>
      enviar("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      }),

    /** Abre a rota do zero: sem registros salvos, com fontes e gráficos prontos. */
    async abrir(rota: string, registros?: object) {
      await ir(origem + "/icon.svg");
      await rodar(`localStorage.clear()`);
      if (registros) {
        const salvo = JSON.stringify(JSON.stringify(registros));
        await rodar(
          `localStorage.setItem("clinica-aurora:registros", ${salvo})`,
        );
      }
      await ir(origem + rota);
      await rodar(`(async () => {
        await document.fonts.ready;
        const faltaGrafico = () =>
          location.pathname === "/" &&
          document.querySelectorAll(".recharts-bar-rectangle").length < 13;
        for (let i = 0; i < 100 && faltaGrafico(); i++)
          await new Promise((r) => setTimeout(r, 50));
      })()`);
      await assentar();
    },

    /** Clica no primeiro botão ou link visível cujo texto casa. */
    async clicar(texto: string) {
      const achou = await rodar<boolean>(`(() => {
        const alvo = [...document.querySelectorAll("button, a")].find(
          (e) => e.checkVisibility({ visibilityProperty: true }) &&
            (e.ariaLabel ?? e.textContent).replace(/\\s+/g, " ").includes(${JSON.stringify(texto)}));
        alvo?.click();
        return !!alvo;
      })()`);
      if (!achou) throw new Error(`Não achei "${texto}" na tela`);
      await assentar();
    },

    /** Leva o mouse até o meio do elemento. */
    apontar,

    /** Clique com o mouse, como o de uma pessoa. Abre campos que o click() não abre. */
    async pressionar(seletor: string) {
      const [x, y] = await apontar(seletor);
      const clique = { x, y, button: "left", clickCount: 1 };
      for (const type of ["mousePressed", "mouseReleased"])
        await enviar("Input.dispatchMouseEvent", { type, ...clique });
      await assentar();
    },

    async tecla(key: string, modifiers = 0) {
      const codigos: Record<string, number> = { Tab: 9, Enter: 13, Escape: 27 };
      const dados = {
        key,
        code: key,
        modifiers,
        windowsVirtualKeyCode: codigos[key],
        text: key === "Enter" ? "\r" : undefined,
      };
      await enviar("Input.dispatchKeyEvent", { type: "keyDown", ...dados });
      await enviar("Input.dispatchKeyEvent", { type: "keyUp", ...dados });
    },

    async foto(inteira = false) {
      const { data } = await enviar<{ data: string }>(
        "Page.captureScreenshot",
        {
          format: "png",
          captureBeyondViewport: inteira,
          ...(inteira && {
            clip: {
              x: 0,
              y: 0,
              scale: 1,
              ...(await rodar<{ width: number; height: number }>(
                "({ width: innerWidth, height: document.documentElement.scrollHeight })",
              )),
            },
          }),
        },
      );
      return Buffer.from(data, "base64");
    },

    /** Regras automáticas da WCAG 2.2 A e AA, mais boas práticas do axe. */
    async axe() {
      await rodar(`window.axe || (0, eval)(${JSON.stringify(AXE)}), true`);
      return rodar<{
        violacoes: string[];
        revisar: string[];
        aprovadas: number;
      }>(`(async () => {
        const r = await axe.run(document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
        });
        const resumo = (l) => l.map((v) => v.id + " [" + v.impact + "]: " + v.nodes.map((n) => n.target.join(" ") + " " + (n.any[0]?.message ?? "")).slice(0, 4).join(" | "));
        return { violacoes: resumo(r.violations), revisar: resumo(r.incomplete), aprovadas: r.passes.length };
      })()`);
    },
  };

  async function ir(url: string) {
    const carregou = new Promise<void>((pronto) => (aoCarregar = pronto));
    await enviar("Page.navigate", { url });
    await carregou;
  }
}

export type Pagina = Awaited<ReturnType<typeof abrirNavegador>>["pagina"];
