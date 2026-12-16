/*
 * Adaptado do ChartTooltip do Tremor (https://tremor.so), Apache License 2.0.
 * Mudanças: cores do projeto, linhas montadas por quem usa, posição presa ao item
 * em vez do cursor, e Esc para fechar. Ver LICENSE-TREMOR nesta pasta.
 */
import {
  useEffect,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import type { TooltipContentProps } from "recharts";

export type LinhaDoCartao = {
  nome: string;
  valor: string;
  /** Classe de cor do quadradinho. Sem ela, a linha fica só com o texto. */
  cor?: string;
};

/** O cartão se posiciona dentro do gráfico inteiro, e só ele responde ao mouse. */
export const CAMADA_DO_CARTAO: CSSProperties = {
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  zIndex: 3,
};

type Props<T> = Pick<
  TooltipContentProps,
  "active" | "payload" | "coordinate"
> & {
  titulo: (item: T) => string;
  linhas: (item: T) => LinhaDoCartao[];
  /** Onde o cartão fica, a partir do centro do item no gráfico. */
  lugar: (centro: { x: number; y: number }) => CSSProperties;
  className?: string;
};

// O Recharts escolhe o item pela posição do mouse. Sobre o cartão, ele deve esperar.
const naoTrocarDeItem = (e: MouseEvent) => e.stopPropagation();

export function CartaoDoGrafico<T>({
  active,
  payload,
  coordinate,
  titulo,
  linhas,
  lugar,
  className = "",
}: Props<T>) {
  const item = payload?.[0]?.payload as T | undefined;
  const [fechado, setFechado] = useState<T>();
  const visivel = active && item !== undefined && item !== fechado;

  useEffect(() => {
    if (!visivel) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFechado(item);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [visivel, item]);

  // Fechar com Esc vale só para esta visita ao item.
  if (!active && fechado !== undefined) setFechado(undefined);
  if (!visivel || !coordinate) return null;

  return (
    <div
      onMouseMove={naoTrocarDeItem}
      style={lugar({ x: coordinate.x ?? 0, y: coordinate.y ?? 0 })}
      className={`pointer-events-auto absolute w-max animate-surgir rounded-xl border border-line bg-surface text-support shadow-[0_6px_20px_rgb(28_25_23/0.1)] transition-[top,left] duration-220 ease-padrao forced-colors:border-[CanvasText] ${className}`}
    >
      <p className="border-b border-line px-3 py-2 font-medium">
        {titulo(item)}
      </p>
      <div className="flex flex-col gap-1 px-3 py-2">
        {linhas(item).map(({ nome, valor, cor }) => (
          <p
            key={nome}
            className="flex items-center gap-2 whitespace-nowrap text-muted"
          >
            <span className={`size-2.5 rounded-[3px] ${cor ?? ""}`} />
            {nome}
            <span className="ml-auto pl-4 font-medium text-ink tabular-nums">
              {valor}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}
