import type { Ref } from "react";
import { Icone, IconeDoMenu } from "@/components/comum/Icone";
import { useForaDoPrototipo } from "./Avisos";
import { Dica } from "./Dica";

const REDONDO =
  "flex size-11 flex-none items-center justify-center text-icon transition-colors";

export function Cabecalho({
  menuAberto,
  aoAlternarMenu,
  botaoDoMenu,
}: {
  menuAberto: boolean;
  aoAlternarMenu: () => void;
  botaoDoMenu: Ref<HTMLButtonElement>;
}) {
  const foraDoPrototipo = useForaDoPrototipo();

  return (
    <header className="relative z-6 flex h-16 flex-none items-center gap-3 border-b border-line bg-shell pr-6 pl-3.5">
      <Dica texto={menuAberto ? "Recolher menu" : "Expandir menu"}>
        <button
          ref={botaoDoMenu}
          type="button"
          aria-label="Menu"
          aria-expanded={menuAberto}
          aria-controls="menu"
          onClick={aoAlternarMenu}
          className={`${REDONDO} rounded-xl hover:bg-shell-hover`}
        >
          <IconeDoMenu aberto={menuAberto} />
        </button>
      </Dica>
      <span className="font-heading text-[1.1875rem] leading-[1.3] font-semibold">
        Clínica Aurora
      </span>
      <div className="ml-auto flex items-center gap-3">
        <Dica texto="Notificações">
          <button
            type="button"
            aria-label="Notificações"
            onClick={() => foraDoPrototipo("Notificações")}
            className={`${REDONDO} rounded-xl hover:bg-shell-hover`}
          >
            <Icone nome="notificacoes" />
          </button>
        </Dica>
        <Dica texto="Perfil">
          <button
            type="button"
            aria-label="Perfil, HS"
            onClick={() => foraDoPrototipo("Perfil")}
            className={`${REDONDO} rounded-full border border-line-strong bg-surface font-medium text-ink-soft`}
          >
            HS
          </button>
        </Dica>
      </div>
    </header>
  );
}
