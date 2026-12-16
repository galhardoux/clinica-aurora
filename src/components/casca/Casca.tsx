"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AreaRolavel } from "./AreaRolavel";
import { Avisos } from "./Avisos";
import { Cabecalho } from "./Cabecalho";
import { MenuLateral } from "./MenuLateral";
import { ProvedorDoMes } from "./MesExibido";
import { useTelaLarga } from "./useTelaLarga";

/** Cabeçalho e menu fixos. Só o conteúdo rola. */
export function Casca({ children }: { children: ReactNode }) {
  const rota = usePathname();
  const telaLarga = useTelaLarga();
  const [recolhido, setRecolhido] = useState(false);
  const [gaveta, setGaveta] = useState(false);
  const botaoDoMenu = useRef<HTMLButtonElement>(null);
  const conteudo = useRef<HTMLElement>(null);
  const gavetaAberta = gaveta && !telaLarga;
  // A receber soma todos os meses, então não tem o que escolher lá.
  const comSeletorDeMes = rota === "/";

  // Quem rola é o conteúdo, não a janela: a tela nova precisa começar do topo.
  useEffect(() => {
    conteudo.current?.scrollTo(0, 0);
  }, [rota]);

  useEffect(() => {
    if (!gavetaAberta) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setGaveta(false);
      botaoDoMenu.current?.focus();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [gavetaAberta]);

  return (
    <Avisos>
      <ProvedorDoMes>
        <div
          className={`${comSeletorDeMes ? "max-md:[--cabecalho:7.25rem]" : ""} flex h-dvh flex-col overflow-hidden baixa:h-auto baixa:min-h-dvh baixa:overflow-visible [--cabecalho:4rem]`}
        >
          <Cabecalho
            comSeletorDeMes={comSeletorDeMes}
            botaoDoMenu={botaoDoMenu}
            menuAberto={telaLarga ? !recolhido : gaveta}
            aoAlternarMenu={() =>
              telaLarga ? setRecolhido(!recolhido) : setGaveta(!gaveta)
            }
          />
          <div className="relative flex min-h-0 flex-1">
            <MenuLateral
              recolhido={recolhido && telaLarga}
              gavetaAberta={gavetaAberta}
              aoNavegar={() => setGaveta(false)}
            />
            <div
              aria-hidden="true"
              onClick={() => setGaveta(false)}
              className={`fixed inset-0 z-4 bg-ink/32 transition-[opacity,visibility] duration-280 lg:hidden ${
                gavetaAberta ? "" : "invisible opacity-0"
              }`}
            />
            <AreaRolavel
              como="main"
              ref={conteudo}
              tabIndex={-1}
              inert={gavetaAberta}
              rolaComTeclado
              className="flex min-w-0 flex-1"
              classNameDaArea="min-w-0 flex-1 scroll-pt-6 scroll-pb-26 overscroll-y-none px-4 pt-6 pb-16 outline-none lg:px-6 lg:pt-8 baixa:overflow-visible"
            >
              <div className="mx-auto max-w-[90rem]">{children}</div>
            </AreaRolavel>
          </div>
        </div>
      </ProvedorDoMes>
    </Avisos>
  );
}
