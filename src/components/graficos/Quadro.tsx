import type { ReactNode } from "react";
import { CARTAO } from "@/components/comum/estilos";

export function Quadro({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <div className={`${CARTAO} flex min-w-0 flex-col gap-2 px-5 py-4`}>
      <h3 className="text-base leading-[1.4] font-semibold">{titulo}</h3>
      {children}
    </div>
  );
}
