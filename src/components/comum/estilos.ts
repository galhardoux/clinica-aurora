const BOTAO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-center leading-[1.3] font-medium transition active:scale-98 motion-reduce:active:scale-100";

/** Os três pesos de botão. Só um primário por bloco. */
export const botao = {
  primario: `${BOTAO} border-primary bg-primary text-white hover:bg-primary-strong disabled:scale-100 disabled:border-shell-hover disabled:bg-shell-hover disabled:text-muted`,
  secundario: `${BOTAO} border-primary-line bg-surface text-primary hover:bg-subtle`,
  terciario: `${BOTAO} border-transparent bg-subtle text-primary hover:bg-shell-hover`,
};

export const CARTAO = "rounded-2xl border border-line bg-surface";

export const NUMERO = "text-figure font-medium tabular-nums";
