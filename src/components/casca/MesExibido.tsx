"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";
import { base } from "@/lib/dados";
import { mesDe } from "@/lib/periodos";

type MesExibido = { mes: string; escolherMes: (mes: string) => void };

const Contexto = createContext<MesExibido>({
  mes: mesDe(base.hoje),
  escolherMes: () => {},
});

/** O mês que o cabeçalho escolhe e a Página inicial mostra. */
export const useMesExibido = () => use(Contexto);

export function ProvedorDoMes({ children }: { children: ReactNode }) {
  const [mes, escolherMes] = useState(mesDe(base.hoje));
  const valor = useMemo(() => ({ mes, escolherMes }), [mes]);
  return <Contexto value={valor}>{children}</Contexto>;
}
