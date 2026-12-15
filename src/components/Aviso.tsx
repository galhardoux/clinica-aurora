"use client";

import { useEffect, useState } from "react";

export type Mensagem = { id: number; texto: string; desfazer?: () => void };

const DURACAO = 8000;

/** Confirmação no rodapé. O tempo para enquanto a pessoa está nela. */
export function Aviso({
  mensagem,
  aoFechar,
}: {
  mensagem: Mensagem | null;
  aoFechar: () => void;
}) {
  const [parado, setParado] = useState(false);

  useEffect(() => {
    if (!mensagem || parado) return;
    const tempo = setTimeout(aoFechar, DURACAO);
    return () => clearTimeout(tempo);
  }, [mensagem, parado, aoFechar]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center p-4 md:p-6"
      onMouseEnter={() => setParado(true)}
      onMouseLeave={() => setParado(false)}
      onFocus={() => setParado(true)}
      onBlur={() => setParado(false)}
    >
      <p role="status" className="sr-only">
        {mensagem?.texto}
      </p>
      {mensagem && (
        <div className="pointer-events-auto flex min-h-14 max-w-full items-center gap-3 rounded-xl bg-ink py-1.5 pr-2 pl-5 text-sm text-white">
          <span aria-hidden="true" className="py-2">
            {mensagem.texto}
          </span>
          {mensagem.desfazer && (
            <button
              type="button"
              onClick={() => {
                setParado(false);
                mensagem.desfazer?.();
              }}
              className="min-h-11 rounded-lg px-4 font-semibold underline underline-offset-4 outline-white hover:bg-white/10 focus-visible:outline-white"
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
