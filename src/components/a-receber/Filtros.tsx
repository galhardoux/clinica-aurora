import { useLayoutEffect, useRef } from "react";
import type { AReceber, Filtro } from "@/lib/aReceber";

/** Largura do fio antes de esticar. Escalar é mais leve que mudar a largura. */
const FIO = 100;

export function Filtros({
  filtros,
  ativo,
  aoEscolher,
}: {
  filtros: AReceber["filtros"];
  ativo: Filtro;
  aoEscolher: (filtro: Filtro) => void;
}) {
  const grupo = useRef<HTMLDivElement>(null);
  const fio = useRef<HTMLSpanElement>(null);

  // O fio desliza até o filtro ativo, que muda de lugar conforme a tela e os números.
  useLayoutEffect(() => {
    const medir = () => {
      const botao = grupo.current?.querySelector<HTMLElement>(
        '[aria-pressed="true"]',
      );
      if (!botao || !fio.current) return;
      const { offsetLeft, offsetTop, offsetHeight, offsetWidth } = botao;
      fio.current.hidden = false;
      fio.current.style.transform = `translate(${offsetLeft}px, ${
        offsetTop + offsetHeight - 1
      }px) scaleX(${offsetWidth / FIO})`;
    };
    const observador = new ResizeObserver(medir);
    for (const botao of grupo.current?.children ?? []) {
      observador.observe(botao);
    }
    medir();
    return () => observador.disconnect();
  }, [ativo]);

  return (
    <div
      ref={grupo}
      role="group"
      aria-label="Filtrar pacientes"
      className="relative mt-6 mb-3 flex flex-wrap border-b border-line-strong"
    >
      {filtros.map(({ filtro, rotulo, quantidade }) => (
        <button
          key={filtro}
          type="button"
          aria-pressed={filtro === ativo}
          onClick={() => filtro !== ativo && aoEscolher(filtro)}
          className="min-h-11 rounded-t-lg px-3 text-left text-muted transition-colors hover:text-ink aria-pressed:font-medium aria-pressed:text-primary"
        >
          {rotulo} ({quantidade})
        </button>
      ))}
      <span
        ref={fio}
        hidden
        aria-hidden="true"
        style={{ width: FIO }}
        className="absolute top-0 left-0 h-0.5 origin-top-left bg-primary transition-transform duration-320 ease-padrao forced-colors:bg-[Highlight]"
      />
    </div>
  );
}
