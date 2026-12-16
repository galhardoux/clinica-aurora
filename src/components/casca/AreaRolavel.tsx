"use client";

import { useRef, type ComponentProps, type RefObject } from "react";
import { useBarraDeRolagem } from "./useBarraDeRolagem";

type Props = Omit<ComponentProps<"div">, "ref"> & {
  como?: "div" | "main";
  ref?: RefObject<HTMLElement | null>;
  classNameDaArea?: string;
  rolaComTeclado?: boolean;
};

/** Área que rola com a barra própria da tela. O conteúdo vai em um único filho. */
export function AreaRolavel({
  como: Elemento = "div",
  ref,
  className = "",
  classNameDaArea = "",
  rolaComTeclado,
  children,
  ...props
}: Props) {
  const propria = useRef<HTMLElement>(null);
  const trilho = useRef<HTMLSpanElement>(null);
  const area = ref ?? propria;
  useBarraDeRolagem({ area, trilho, rolaComTeclado });

  return (
    <div className={`relative ${className}`}>
      <Elemento
        ref={area as RefObject<HTMLDivElement | null>}
        className={`overflow-x-hidden overflow-y-auto com-mouse:scrollbar-none ${classNameDaArea}`}
        {...props}
      >
        {children}
      </Elemento>
      <span
        ref={trilho}
        aria-hidden="true"
        className="group/trilho invisible absolute inset-y-0.5 right-0 z-2 w-3.5 touch-none opacity-0 transition-[opacity,visibility] duration-240 data-ativo:visible data-ativo:opacity-100"
      >
        <span className="absolute top-0 right-[3px] w-1.5 rounded-full bg-mist-400 transition-[background-color,width] group-hover/trilho:w-2 group-hover/trilho:bg-mist-500 group-data-pego/trilho:w-2 group-data-pego/trilho:bg-mist-500 forced-colors:bg-[Highlight]" />
      </span>
    </div>
  );
}
