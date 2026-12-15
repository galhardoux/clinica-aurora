"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { base } from "@/lib/dados";
import { dataPorExtenso, dinheiroCurto } from "@/lib/formato";
import { somar } from "@/lib/metricas";
import { estaEmAberto } from "@/lib/receber";
import { useRegistros } from "./useRegistros";

export function Cabecalho() {
  const rota = usePathname();
  const { consultas } = useRegistros();
  const emAberto = somar(consultas.filter(estaEmAberto));

  const aba = (href: string) => ({
    href,
    "aria-current": rota === href ? ("page" as const) : undefined,
    className:
      "inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent text-muted hover:text-ink aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-ink",
  });

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-10 gap-y-1 px-5 pt-4 md:px-20 md:pt-5">
        <span className="font-heading text-lg font-bold tracking-tight">
          Clínica Aurora
        </span>
        <span className="ml-auto text-sm text-muted md:order-last">
          {dataPorExtenso(base.hoje)}
        </span>
        <nav
          aria-label="Telas"
          className="flex w-full gap-7 text-[15px] md:w-auto"
        >
          <Link {...aba("/")}>Visão geral</Link>
          <Link {...aba("/a-receber")}>
            A receber
            {emAberto > 0 && (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                {dinheiroCurto(emAberto)}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
