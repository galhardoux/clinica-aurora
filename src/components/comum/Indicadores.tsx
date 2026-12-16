import type { ReactNode } from "react";
import { CARTAO, NUMERO } from "./estilos";

/** Números lado a lado num quadro só. O rodapé, quando existe, vale para todos. */
export function Indicadores({
  children,
  rodape,
  className = "",
}: {
  children: ReactNode;
  rodape?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${CARTAO} overflow-hidden ${className}`}>
      <div className="flex divide-line max-sm:flex-col max-sm:divide-y sm:divide-x">
        {children}
      </div>
      {rodape}
    </div>
  );
}

export function Indicador({
  rotulo,
  valor,
  children,
}: {
  rotulo: string;
  valor: string;
  children: ReactNode;
}) {
  return (
    <div className="@container flex min-w-0 flex-1 flex-col gap-2 p-4">
      <h2 className="leading-[1.45]">{rotulo}</h2>
      <p className={`${NUMERO} @max-[13.5rem]:text-[1.75rem]`}>{valor}</p>
      <div className="text-support text-muted">{children}</div>
    </div>
  );
}
