import type { Ref } from "react";
import { Icone, IconeDoMenu } from "@/components/comum/Icone";
import { useForaDoPrototipo } from "./Avisos";
import { Dica } from "./Dica";
import { SeletorDeMes } from "./SeletorDeMes";

const REDONDO =
  "flex size-11 flex-none items-center justify-center text-icon transition-colors";

export function Cabecalho({
  menuAberto,
  aoAlternarMenu,
  botaoDoMenu,
  comSeletorDeMes,
}: {
  menuAberto: boolean;
  aoAlternarMenu: () => void;
  botaoDoMenu: Ref<HTMLButtonElement>;
  comSeletorDeMes: boolean;
}) {
  const foraDoPrototipo = useForaDoPrototipo();

  return (
    <header className="relative z-6 grid h-(--cabecalho) flex-none grid-cols-[1fr_auto_1fr] grid-rows-[4rem] items-center gap-x-3 border-b border-line bg-shell">
      <div className="flex items-center gap-3 pl-3.5 max-md:col-span-2">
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
      </div>
      {/* As colunas dos lados têm a mesma largura: o mês fica no centro da janela. */}
      {comSeletorDeMes && (
        <div className="justify-self-center max-md:col-span-full max-md:row-start-2 max-md:self-start">
          <SeletorDeMes />
        </div>
      )}
      <div className="col-start-3 row-start-1 flex items-center gap-3 justify-self-end pr-6">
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
