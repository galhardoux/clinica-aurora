import { emMil } from "@/lib/formato";
import type { VisaoGeral } from "@/lib/visaoGeral";

const ALTURA = 132;

export function FaturamentoPorMes({ meses }: Pick<VisaoGeral, "meses">) {
  const maior = Math.max(...meses.map((m) => m.projecao ?? m.realizado), 1);
  const altura = (valor: number) => Math.round((valor / maior) * ALTURA);
  const corrente = meses.find((m) => m.projecao !== null);
  const projetado = (valor: number) => emMil(Math.round(valor / 1000) * 1000);

  return (
    <figure>
      <figcaption className="mb-4 text-sm text-muted">
        Faturamento por mês, em R$
      </figcaption>
      <ul className="flex items-end gap-4">
        {meses.map((m) => (
          <li key={m.mes} className="flex-1 text-center text-sm">
            <span className="mb-1.5 block font-medium whitespace-nowrap tabular-nums">
              {m.projecao === null ? (
                emMil(m.realizado)
              ) : (
                <>
                  <span aria-hidden="true">≈ </span>
                  <span className="sr-only">projeção de </span>
                  {projetado(m.projecao)}
                </>
              )}
            </span>
            <span aria-hidden="true" className="block">
              {m.projecao !== null && (
                <span
                  className="block rounded-t-md border-2 border-b-0 border-dashed border-bar"
                  style={{ height: altura(m.projecao - m.realizado) }}
                />
              )}
              <span
                className={`block ${m.projecao === null ? "rounded-t-md" : ""} ${
                  m.selecionado ? "bg-primary" : "bg-bar"
                }`}
                style={{ height: altura(m.realizado) }}
              />
            </span>
            <span
              className={`mt-2 block text-xs ${
                m.selecionado ? "font-semibold" : "text-muted"
              }`}
            >
              {m.nome}
            </span>
          </li>
        ))}
      </ul>
      {corrente && (
        <p className="mt-3 text-xs text-muted">
          {corrente.nome}: {emMil(corrente.realizado)} já entraram. O tracejado é
          a projeção da agenda, já descontando faltas, cancelamentos e
          atendimentos não pagos.
        </p>
      )}
    </figure>
  );
}
