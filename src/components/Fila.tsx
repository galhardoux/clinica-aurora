import type { PacienteNaFila, Status } from "@/lib/aReceber";
import { dinheiro } from "@/lib/formato";

const COR: Record<Status, string> = {
  Pendente: "text-muted",
  Contatado: "text-primary",
  "Para segunda": "text-warning",
  Recebido: "text-success",
};

export function EtiquetaDeStatus({ status }: { status: Status }) {
  return (
    <span className={`font-medium whitespace-nowrap ${COR[status]}`}>
      {status}
      {status === "Recebido" && <span aria-hidden="true"> ✓</span>}
    </span>
  );
}

export function Fila({
  pacientes,
  selecionada,
  vazio,
  aoEscolher,
}: {
  pacientes: PacienteNaFila[];
  selecionada: string | undefined;
  vazio: string;
  aoEscolher: (paciente: string) => void;
}) {
  const ninguemDeve = pacientes.every((p) => p.status === "Recebido");

  return (
    <section
      aria-label="Fila de cobrança"
      className="overflow-hidden rounded-2xl border border-line-strong bg-surface"
    >
      {ninguemDeve && <p className="px-5 py-6 leading-relaxed">{vazio}</p>}
      <ul className="max-h-[440px] overflow-y-auto lg:max-h-[720px]">
        {pacientes.map((p) => (
          <li key={p.paciente} className="border-b border-line last:border-b-0">
            <button
              type="button"
              aria-current={p.paciente === selecionada ? "true" : undefined}
              onClick={() => aoEscolher(p.paciente)}
              className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 px-5 py-3.5 text-left text-sm -outline-offset-2 hover:bg-bg aria-[current=true]:bg-primary-soft"
            >
              <span className="text-base font-semibold">{p.paciente}</span>
              <span className="text-right text-base font-semibold tabular-nums">
                {p.abertos.length > 0 && dinheiro(p.total)}
              </span>
              <span className="text-muted">{p.resumo}</span>
              <span className="text-right">
                <EtiquetaDeStatus status={p.status} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
