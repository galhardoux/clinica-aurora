/** Confirmação no rodapé. Fica até a próxima ação: ninguém perde a chance de desfazer. */
export function Aviso({
  texto,
  aoDesfazer,
  aoFechar,
}: {
  texto: string;
  /** Sem ele, o texto é só anunciado pelo leitor de tela. */
  aoDesfazer?: () => void;
  aoFechar: () => void;
}) {
  const botao =
    "min-h-11 rounded-lg px-3 hover:bg-white/10 focus-visible:outline-white";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center p-4 md:p-6">
      <p role="status" className="sr-only">
        {texto}
      </p>
      {aoDesfazer && (
        <div className="pointer-events-auto flex min-h-14 max-w-full flex-wrap items-center gap-x-1 rounded-xl bg-ink py-1.5 pr-2 pl-5 text-sm text-white">
          <span aria-hidden="true" className="mr-2 py-2">
            {texto}
          </span>
          <button
            type="button"
            onClick={aoDesfazer}
            className={`${botao} font-semibold underline underline-offset-4`}
          >
            Desfazer
          </button>
          <button type="button" onClick={aoFechar} className={botao}>
            Fechar
          </button>
        </div>
      )}
    </div>
  );
}
