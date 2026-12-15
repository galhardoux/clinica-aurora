import type { Kpi, Tendencia } from "@/lib/visaoGeral";

const SINAL = {
  alta: { seta: "▲", leitura: "Alta de", cor: "text-success" },
  queda: { seta: "▼", leitura: "Queda de", cor: "text-danger" },
  igual: { seta: "", leitura: "Igual,", cor: "text-muted" },
};

function Variacao({ direcao, quanto, base }: Tendencia) {
  const sinal = SINAL[direcao];
  return (
    <>
      <span className={`font-semibold whitespace-nowrap ${sinal.cor}`}>
        <span aria-hidden="true">{sinal.seta} </span>
        <span className="sr-only">{sinal.leitura} </span>
        {quanto}
      </span>{" "}
      {base}
    </>
  );
}

export function Numeros({ kpis }: { kpis: Kpi[] }) {
  const colunas =
    kpis.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-4";
  return (
      <dl className={`grid gap-px overflow-hidden rounded-2xl border border-line bg-line ${colunas}`}>
        {kpis.map((kpi) => (
          <div
            key={kpi.rotulo}
            className={`px-6 py-5 ${kpi.destaque ? "bg-warning-soft" : "bg-surface"}`}
          >
            <dt className="text-sm text-muted">{kpi.rotulo}</dt>
            <dd>
              <span
                className={`mt-1 mb-2 block text-[32px] leading-tight font-semibold tracking-tight tabular-nums ${
                  kpi.destaque
                    ? "text-warning"
                    : kpi.positivo
                      ? "text-success"
                      : ""
                }`}
              >
                {kpi.valor}
              </span>
              <span className="block text-sm">
                {kpi.tendencia ? (
                  <Variacao {...kpi.tendencia} />
                ) : (
                  <span className="font-medium">{kpi.detalhe}</span>
                )}
              </span>
              <span className="mt-0.5 block text-sm text-muted">
                {kpi.apoio}
              </span>
            </dd>
          </div>
        ))}
      </dl>
  );
}

export function Kpis({ legenda, kpis }: { legenda: string; kpis: Kpi[] }) {
  return (
    <section aria-labelledby="legenda-kpis">
      <h2 id="legenda-kpis" className="mb-3 text-sm font-medium text-muted">
        {legenda}
      </h2>
      <Numeros kpis={kpis} />
      <p className="mt-3 text-sm text-muted">
        Faturamento é a soma dos atendimentos realizados <strong>e</strong>{" "}
        pagos, no mês do atendimento.
      </p>
    </section>
  );
}
