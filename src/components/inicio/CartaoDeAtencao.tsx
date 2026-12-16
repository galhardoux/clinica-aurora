"use client";

import { useId } from "react";
import { useForaDoPrototipo } from "@/components/casca/Avisos";
import { botao, CARTAO, NUMERO } from "@/components/comum/estilos";
import type { PontoDeAtencao } from "@/lib/paginaInicial";

type Props = PontoDeAtencao & {
  acao: string;
  /** Módulo que ainda não existe e vai tratar deste ponto. */
  modulo: string;
};

export function CartaoDeAtencao({
  titulo,
  numero,
  resumo,
  detalhe,
  acao,
  modulo,
}: Props) {
  const id = useId();
  const foraDoPrototipo = useForaDoPrototipo();

  return (
    <section
      aria-labelledby={id}
      className={`${CARTAO} flex flex-col items-start gap-2 p-5`}
    >
      <h3 id={id} className="text-base leading-[1.4] font-semibold">
        {titulo}
      </h3>
      <p className={`${NUMERO} max-md:text-[1.75rem]`}>{numero}</p>
      <p>{resumo}</p>
      <p className="mb-3 flex-1 text-support text-muted">{detalhe}</p>
      <button
        type="button"
        onClick={() => foraDoPrototipo(modulo)}
        className={botao.secundario}
      >
        {acao}
      </button>
    </section>
  );
}
