import type { AReceber } from "@/lib/aReceber";
import { dinheiroCurto, plural } from "@/lib/formato";

export function IdadeDaDivida({ idade }: Pick<AReceber, "idade">) {
  const maior = Math.max(...idade.map((f) => f.valor));

  return (
    <section aria-labelledby="idade">
      <h2 id="idade" className="mb-3 text-sm font-medium text-muted">
        Há quanto tempo está em aberto
      </h2>
      <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded">
        {idade
          .filter((f) => f.valor > 0)
          .map((f) => (
            <span
              key={f.rotulo}
              className={f.valor === maior ? "bg-primary" : "bg-bar"}
              style={{ flexGrow: f.valor, flexBasis: 0 }}
            />
          ))}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm md:grid-cols-4">
        {idade.map((f) => (
          <div key={f.rotulo}>
            <dt className="text-muted">{f.rotulo}</dt>
            <dd className={f.valor === maior ? "font-semibold" : ""}>
              {dinheiroCurto(f.valor)}
              <span className="font-normal text-muted">
                {" "}
                em {plural(f.atendimentos, "atendimento", "atendimentos")}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
