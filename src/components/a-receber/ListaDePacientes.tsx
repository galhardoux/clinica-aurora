import { AreaRolavel } from "@/components/casca/AreaRolavel";
import { ROTULO_DA_SITUACAO, type PacienteNaLista } from "@/lib/aReceber";
import { dinheiro } from "@/lib/formato";

export function ListaDePacientes({
  pacientes,
  escolhido,
  vazio,
  aoEscolher,
}: {
  pacientes: PacienteNaLista[];
  escolhido?: string;
  vazio: string;
  aoEscolher: (paciente: string) => void;
}) {
  return (
    // A lista não empurra a altura: quem manda é o painel ao lado.
    <AreaRolavel
      className="bg-subtle max-lg:h-84 max-lg:border-b max-lg:border-line-strong lg:border-r lg:border-line"
      classNameDaArea="absolute inset-0"
    >
      {pacientes.length === 0 ? (
        <p className="px-4 py-5 text-muted">{vazio}</p>
      ) : (
        <ul aria-label="Pacientes" className="animate-surgir">
          {pacientes.map((p) => (
            <li key={p.paciente}>
              <Linha
                paciente={p}
                atual={p.paciente === escolhido}
                aoEscolher={() => aoEscolher(p.paciente)}
              />
            </li>
          ))}
        </ul>
      )}
    </AreaRolavel>
  );
}

function Linha({
  paciente: { paciente, situacao, quitado, total, resumo },
  atual,
  aoEscolher,
}: {
  paciente: PacienteNaLista;
  atual: boolean;
  aoEscolher: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={atual}
      onClick={aoEscolher}
      className="group flex min-h-21 w-full flex-col justify-center gap-1.5 border-b border-line px-4 py-3.5 text-left transition-colors hover:bg-shell-hover focus-visible:-outline-offset-3 aria-[current=true]:bg-surface"
    >
      <span className="flex w-full items-baseline gap-2">
        <span className="group-aria-[current=true]:font-medium">
          {paciente}
        </span>
        {situacao && (
          <span className="text-support font-medium text-primary">
            {ROTULO_DA_SITUACAO[situacao]}
          </span>
        )}
        <span className="ml-auto font-medium whitespace-nowrap tabular-nums">
          {quitado ? "Recebido" : dinheiro(total)}
        </span>
      </span>
      <span className="text-support text-muted group-aria-[current=true]:text-ink-soft">
        {resumo}
      </span>
    </button>
  );
}
