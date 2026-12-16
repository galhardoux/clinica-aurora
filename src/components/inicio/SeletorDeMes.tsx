import { Dica } from "@/components/casca/Dica";
import { Icone } from "@/components/comum/Icone";

type Mes = { mes: string; nome: string };

/** Passa de um mês para o outro. O leitor de tela ouve o mês novo. */
export function SeletorDeMes({
  meses,
  selecionado,
  aoEscolher,
}: {
  /** Do mais antigo ao corrente. */
  meses: Mes[];
  selecionado: string;
  aoEscolher: (mes: string) => void;
}) {
  const i = meses.findIndex(({ mes }) => mes === selecionado);
  const atual = meses[i];
  if (!atual) return null;

  return (
    <div
      role="group"
      aria-label="Mês exibido"
      className="inline-flex items-center rounded-xl border border-line-strong bg-surface"
    >
      <Passo para={meses[i - 1]} sentido="anterior" aoEscolher={aoEscolher} />
      <p aria-live="polite" className="min-w-36 text-center font-medium">
        {atual.nome} de {atual.mes.slice(0, 4)}
      </p>
      <Passo para={meses[i + 1]} sentido="seguinte" aoEscolher={aoEscolher} />
    </div>
  );
}

function Passo({
  para,
  sentido,
  aoEscolher,
}: {
  /** Sem mês para esse lado, o botão fica apagado, mas não perde o foco. */
  para: Mes | undefined;
  sentido: "anterior" | "seguinte";
  aoEscolher: (mes: string) => void;
}) {
  const texto = para ? `Ver ${para.nome.toLowerCase()}` : `Sem mês ${sentido}`;
  return (
    <Dica texto={texto}>
      <button
        type="button"
        aria-label={texto}
        aria-disabled={!para}
        onClick={() => para && aoEscolher(para.mes)}
        className="grid size-11 place-items-center rounded-xl text-icon transition-colors hover:bg-shell-hover aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:opacity-40"
      >
        <Icone
          nome="seta"
          className={sentido === "anterior" ? "-rotate-90" : "rotate-90"}
        />
      </button>
    </Dica>
  );
}
