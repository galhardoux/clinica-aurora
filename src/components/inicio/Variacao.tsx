import type { Variacao } from "@/lib/paginaInicial";

const SINAL = {
  alta: { sinal: "+", cor: "text-success" },
  queda: { sinal: "−", cor: "text-danger" },
  igual: { sinal: "", cor: "" },
};

/** +21%. O sinal também diz a direção, para não depender da cor. */
export function VariacaoDoIndicador({ direcao, quanto }: Variacao) {
  const { sinal, cor } = SINAL[direcao];
  return (
    <span className={`font-semibold ${cor}`}>
      {sinal}
      {quanto}
    </span>
  );
}
