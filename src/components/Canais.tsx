import { emMil } from "@/lib/formato";
import type { VisaoGeral } from "@/lib/visaoGeral";

type Props = Pick<VisaoGeral, "canais" | "canalEmDestaque" | "colunas">;

export function Canais({ canais, canalEmDestaque, colunas }: Props) {
  const maior = Math.max(...canais.map((c) => c.valor), 1);
  const celula = "border-t border-line py-2.5 text-right tabular-nums";

  return (
    <table className="w-full text-sm">
      <caption className="mb-2 text-left text-sm text-muted">
        Faturamento por canal, em R$
      </caption>
      <thead>
        <tr className="text-xs text-muted">
          <th scope="col" className="pb-2 text-left font-medium">
            Canal
          </th>
          <td className="hidden w-[30%] sm:table-cell" aria-hidden="true" />
          <th scope="col" className="pb-2 pl-3 text-right font-medium">
            {colunas.valor}
          </th>
          {colunas.comparacao && (
            <th scope="col" className="pb-2 pl-3 text-right font-medium">
              {colunas.comparacao}
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {canais.map(({ canal, valor, diferenca }) => {
          const destaque = canal === canalEmDestaque;
          return (
            <tr key={canal} className={destaque ? "font-semibold" : ""}>
              <th
                scope="row"
                className={`border-t border-line py-2.5 pr-3 text-left whitespace-nowrap ${
                  destaque ? "font-semibold" : "font-normal"
                }`}
              >
                {canal}
              </th>
              <td
                className="hidden border-t border-line sm:table-cell"
                aria-hidden="true"
              >
                <div
                  className={`h-2.5 rounded-sm ${destaque ? "bg-primary" : "bg-bar"}`}
                  style={{ width: `${Math.max(2, (valor / maior) * 100)}%` }}
                />
              </td>
              <td className={`${celula} pl-3 whitespace-nowrap`}>
                {emMil(valor)}
              </td>
              {diferenca !== null && (
                <td className={`${celula} pl-3 whitespace-nowrap`}>
                  <span
                    className={diferenca < 0 ? "text-danger" : "text-success"}
                  >
                    <span aria-hidden="true">
                      {diferenca < 0 ? "▼" : "▲"}{" "}
                    </span>
                    <span className="sr-only">
                      {diferenca < 0 ? "queda de " : "alta de "}
                    </span>
                    {emMil(Math.abs(diferenca))}
                  </span>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
