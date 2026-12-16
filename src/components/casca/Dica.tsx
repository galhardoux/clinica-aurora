"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ESPERA_PARA_ABRIR = 350;
const ESPERA_PARA_FECHAR = 120;
/** Perto da borda, a dica se alinha pela ponta para não sair da janela. */
const BORDA = 60;

type Alinhamento = "centro" | "inicio" | "fim";
type Lugar = { x: number; y: number; alinhamento: Alinhamento };

const CAIXA = {
  direita: "-translate-y-1/2 pl-2.5",
  centro: "-translate-x-1/2 pt-2.5",
  inicio: "-translate-x-[22px] pt-2.5",
  fim: "-translate-x-[calc(100%-22px)] pt-2.5",
};

const PONTA = {
  direita: "top-1/2 -left-[3px] -translate-y-1/2",
  centro: "-top-[3px] left-1/2 -translate-x-1/2",
  inicio: "-top-[3px] left-[18px]",
  fim: "-top-[3px] right-[18px]",
};

/**
 * Nome de um botão que só tem ícone. Aparece com o mouse parado ou com o foco do
 * teclado, fecha com Esc e continua aberta se o mouse passar para ela (WCAG
 * 1.4.13). O leitor de tela já lê o nome no próprio botão.
 */
export function Dica({
  texto,
  lado = "abaixo",
  ativa = true,
  children,
}: {
  texto: string;
  lado?: "abaixo" | "direita";
  ativa?: boolean;
  /** Um único botão ou link. */
  children: ReactNode;
}) {
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  function agendar(acao: () => void, ms: number) {
    clearTimeout(espera.current);
    espera.current = setTimeout(acao, ms);
  }
  // Na hora: a dica não pode cobrir o próximo botão que recebe o foco.
  function fechar() {
    clearTimeout(espera.current);
    setLugar(null);
  }

  function abrir(botao: Element) {
    const r = botao.getBoundingClientRect();
    const aoLado = lado === "direita";
    setLugar({
      x: aoLado ? r.right : r.left + r.width / 2,
      y: aoLado ? r.top + r.height / 2 : r.bottom,
      alinhamento:
        r.left < BORDA
          ? "inicio"
          : r.right > window.innerWidth - BORDA
            ? "fim"
            : "centro",
    });
  }

  useEffect(() => () => clearTimeout(espera.current), []);

  useEffect(() => {
    if (!lugar) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLugar(null);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [lugar]);

  const posicao = lado === "direita" ? lado : lugar?.alinhamento;

  return (
    <span
      className="contents"
      onMouseEnter={(e) => {
        const botao = e.currentTarget.firstElementChild;
        if (!botao || !matchMedia("(hover: hover)").matches) return;
        agendar(() => abrir(botao), lugar ? 0 : ESPERA_PARA_ABRIR);
      }}
      onMouseLeave={() => agendar(() => setLugar(null), ESPERA_PARA_FECHAR)}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) abrir(e.target);
      }}
      onBlur={fechar}
      onClick={fechar}
    >
      {children}
      {ativa &&
        lugar &&
        posicao &&
        createPortal(
          <span
            aria-hidden="true"
            className={`fixed z-10 ${CAIXA[posicao]}`}
            style={{ left: lugar.x, top: lugar.y }}
          >
            <span className="relative block animate-surgir rounded-lg border border-transparent bg-ink px-2.5 py-1.5 text-support font-medium whitespace-nowrap text-white">
              <span
                className={`absolute size-2 rotate-45 rounded-[1px] bg-ink forced-colors:hidden ${PONTA[posicao]}`}
              />
              {texto}
            </span>
          </span>,
          document.body,
        )}
    </span>
  );
}
