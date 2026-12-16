import { useEffect, type RefObject } from "react";

/** Quanto tempo a rolagem leva para alcançar o alvo, em ms. */
const INERCIA = 85;
const MENOR_PUXADOR = 36;

/**
 * Rolagem que desliza até o alvo. Novos impulsos no meio do caminho só mudam o
 * alvo, então vários giros da roda viram um movimento só.
 */
function criarDeslize(area: HTMLElement) {
  let alvo: number | null = null;
  const maximo = () => area.scrollHeight - area.clientHeight;

  function passo(y: number, antes: number) {
    requestAnimationFrame((agora) => {
      if (alvo === null) return;
      const quadro = Math.min(50, agora - antes);
      const novo = y + (alvo - y) * (1 - Math.exp(-quadro / INERCIA));
      if (Math.abs(alvo - novo) < 0.6) {
        area.scrollTop = alvo;
        alvo = null;
        return;
      }
      area.scrollTop = novo;
      passo(novo, agora);
    });
  }

  return {
    maximo,
    parar: () => {
      alvo = null;
    },
    /** Devolve falso quando já está no fim e não há para onde ir. */
    andar(quanto: number): boolean {
      const parado = alvo === null;
      const de = alvo ?? area.scrollTop;
      const novo = Math.max(0, Math.min(maximo(), de + quanto));
      if (parado && Math.abs(novo - de) < 1) return false;
      alvo = novo;
      if (parado) passo(area.scrollTop, performance.now());
      return true;
    },
  };
}

type Opcoes = {
  area: RefObject<HTMLElement | null>;
  trilho: RefObject<HTMLElement | null>;
  /** As setas, Page Down e o espaço rolam esta área quando nada tem o foco. */
  rolaComTeclado?: boolean;
};

/**
 * Barra de rolagem própria, desenhada por cima do conteúdo: nada se desloca quando
 * ela aparece. Mexe direto no DOM porque a rolagem muda a cada quadro.
 */
export function useBarraDeRolagem({ area, trilho, rolaComTeclado }: Opcoes) {
  useEffect(() => {
    const a = area.current;
    const t = trilho.current;
    const puxador = t?.firstElementChild as HTMLElement | null | undefined;
    if (!a || !t || !puxador) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const deslize = criarDeslize(a);
    const escuta = new AbortController();
    const { signal } = escuta;

    const desenhar = () => {
      const max = deslize.maximo();
      t.toggleAttribute("data-ativo", max > 1);
      if (max <= 1) return;
      const altura = Math.max(
        MENOR_PUXADOR,
        (t.clientHeight * a.clientHeight) / a.scrollHeight,
      );
      const topo = (a.scrollTop / max) * (t.clientHeight - altura);
      puxador.style.setProperty("height", `${altura}px`);
      puxador.style.setProperty("transform", `translateY(${topo}px)`);
    };

    const girar = (e: WheelEvent) => {
      // A lista de um campo aberto tem a própria rolagem.
      if ((e.target as Element).closest("select")) return;
      // Só a roda do mouse anda em passos de 120. Touchpad e toque já são contínuos.
      const passos = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
      const ehRoda = !!passos && passos % 120 === 0;
      if (!ehRoda || e.defaultPrevented || e.ctrlKey || e.shiftKey) return;
      const linhas = e.deltaMode === WheelEvent.DOM_DELTA_LINE;
      if (deslize.andar(e.deltaY * (linhas ? 40 : 1))) e.preventDefault();
    };

    const teclar = (e: KeyboardEvent) => {
      if (e.target !== document.body) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const pagina = a.clientHeight * 0.85;
      const distancias: Record<string, number> = {
        ArrowDown: 60,
        ArrowUp: -60,
        PageDown: pagina,
        PageUp: -pagina,
        " ": e.shiftKey ? -pagina : pagina,
        Home: -a.scrollHeight,
        End: a.scrollHeight,
      };
      const distancia = distancias[e.key];
      if (distancia && deslize.andar(distancia)) e.preventDefault();
    };

    const pegar = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      deslize.parar();
      const porPixel =
        deslize.maximo() / (t.clientHeight - puxador.offsetHeight);
      if (e.target !== puxador) {
        const noTrilho = e.clientY - t.getBoundingClientRect().top;
        a.scrollTop = (noTrilho - puxador.offsetHeight / 2) * porPixel;
      }
      const inicio = a.scrollTop - e.clientY * porPixel;
      const solta = new AbortController();
      const soltar = () => {
        t.removeAttribute("data-pego");
        solta.abort();
      };
      t.setPointerCapture(e.pointerId);
      t.setAttribute("data-pego", "");
      t.addEventListener(
        "pointermove",
        (m) => {
          a.scrollTop = inicio + m.clientY * porPixel;
        },
        { signal: solta.signal },
      );
      t.addEventListener("pointerup", soltar, { signal: solta.signal });
      t.addEventListener("pointercancel", soltar, { signal: solta.signal });
    };

    a.addEventListener("scroll", desenhar, { passive: true, signal });
    a.addEventListener("wheel", girar, { passive: false, signal });
    a.addEventListener("keydown", deslize.parar, { signal });
    t.addEventListener("pointerdown", pegar, { signal });
    if (rolaComTeclado)
      document.addEventListener("keydown", teclar, { signal });

    const observador = new ResizeObserver(desenhar);
    observador.observe(a);
    for (const filho of a.children) observador.observe(filho);
    desenhar();

    return () => {
      deslize.parar();
      escuta.abort();
      observador.disconnect();
    };
  }, [area, trilho, rolaComTeclado]);
}
