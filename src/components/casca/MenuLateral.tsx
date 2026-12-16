import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icone, type NomeDoIcone } from "@/components/comum/Icone";
import { useForaDoPrototipo } from "./Avisos";
import { Dica } from "./Dica";

type Modulo = { nome: string; icone: NomeDoIcone; href?: string };

const GRUPOS: { titulo: string; modulos: Modulo[] }[] = [
  {
    titulo: "Principal",
    modulos: [
      { nome: "Página inicial", icone: "inicio", href: "/" },
      { nome: "Agenda", icone: "agenda" },
    ],
  },
  {
    titulo: "Gestão",
    modulos: [
      { nome: "A receber", icone: "dinheiro", href: "/a-receber" },
      { nome: "Avaliações", icone: "avaliacao" },
      { nome: "Profissionais", icone: "pessoas" },
      { nome: "Canais de divulgação", icone: "divulgacao" },
    ],
  },
];

const RODAPE: Modulo[] = [
  { nome: "Suporte", icone: "ajuda" },
  { nome: "Configurações", icone: "configuracoes" },
];

const ITEM =
  "flex min-h-11 w-full items-center gap-2 overflow-hidden rounded-xl border border-transparent pr-1.5 pl-[11px] text-left transition-colors hover:bg-shell-hover aria-[current=page]:border-primary aria-[current=page]:bg-shell-active aria-[current=page]:font-medium aria-[current=page]:text-primary-strong";

/** Os textos somem quando o menu recolhe, mas continuam sendo o nome dos botões. */
const ROTULO =
  "transition-opacity duration-200 lg:group-data-recolhido/menu:opacity-0";

type Props = {
  recolhido: boolean;
  /** Em telas estreitas, o menu abre por cima do conteúdo. */
  gavetaAberta: boolean;
  aoNavegar: () => void;
};

export function MenuLateral({ recolhido, gavetaAberta, aoNavegar }: Props) {
  const lista = (modulos: Modulo[]) => (
    <ul className="flex flex-col gap-0.5">
      {modulos.map((m) => (
        <li key={m.nome}>
          <Dica texto={m.nome} lado="direita" ativa={recolhido}>
            <ItemDoMenu modulo={m} aoNavegar={aoNavegar} />
          </Dica>
        </li>
      ))}
    </ul>
  );

  return (
    <nav
      id="menu"
      aria-label="Principal"
      data-recolhido={recolhido || undefined}
      className={`group/menu flex w-64 flex-none scrollbar-none flex-col gap-4 overflow-x-hidden overflow-y-auto overscroll-contain border-r border-line bg-shell px-3 py-2 transition-[width,transform,visibility] duration-340 ease-padrao lg:data-recolhido:w-18 max-lg:fixed max-lg:top-(--cabecalho) max-lg:bottom-0 max-lg:left-0 max-lg:z-5 ${
        gavetaAberta
          ? "max-lg:shadow-xl"
          : "max-lg:invisible max-lg:-translate-x-full"
      }`}
    >
      <div className="flex flex-col gap-2 lg:flex-1">
        {GRUPOS.map(({ titulo, modulos }, i) => (
          <div
            key={titulo}
            className={i > 0 ? "border-t border-line pt-2" : ""}
          >
            <Titulo>{titulo}</Titulo>
            {lista(modulos)}
          </div>
        ))}
      </div>
      {lista(RODAPE)}
    </nav>
  );
}

const Titulo = ({ children }: { children: ReactNode }) => (
  <p className="px-3 py-1.5 text-support leading-[1.4] font-medium whitespace-nowrap text-muted">
    <span className={ROTULO}>{children}</span>
  </p>
);

function ItemDoMenu({
  modulo: { nome, icone, href },
  aoNavegar,
}: {
  modulo: Modulo;
  aoNavegar: () => void;
}) {
  const rota = usePathname();
  const foraDoPrototipo = useForaDoPrototipo();
  const conteudo = (
    <>
      <Icone
        nome={icone}
        className={rota === href ? "text-primary-strong" : "text-icon"}
      />
      {/* Largura fixa: o nome não quebra enquanto o menu encolhe. */}
      <span className={`w-45 flex-none ${ROTULO}`}>{nome}</span>
    </>
  );

  if (!href) {
    return (
      <button
        type="button"
        onClick={() => foraDoPrototipo(nome)}
        className={ITEM}
      >
        {conteudo}
      </button>
    );
  }
  return (
    <Link
      href={href}
      aria-current={rota === href ? "page" : undefined}
      onNavigate={aoNavegar}
      className={ITEM}
    >
      {conteudo}
    </Link>
  );
}
