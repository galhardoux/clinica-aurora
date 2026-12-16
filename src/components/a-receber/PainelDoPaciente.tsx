import { useId, type Ref } from "react";
import type { PacienteNaLista } from "@/lib/aReceber";
import { dinheiro } from "@/lib/formato";
import type { Parte } from "@/lib/pagamento";
import type { Consulta } from "@/lib/tipos";
import { Atendimentos } from "./Atendimentos";
import { Cobranca } from "./Cobranca";
import { TITULO_DO_BLOCO } from "./estilos";

export function PainelDoPaciente({
  paciente,
  refDoNome,
  aoReceber,
  aoEnviar,
  aoAlternarPessoal,
}: {
  paciente: PacienteNaLista;
  /** Recebe o foco depois de uma ação que tira o botão da tela. */
  refDoNome: Ref<HTMLHeadingElement>;
  aoReceber: (itens: Consulta[], partes: Parte[]) => void;
  aoEnviar: () => void;
  aoAlternarPessoal: () => void;
}) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 animate-surgir flex-col gap-4 px-5 pt-4 pb-5"
    >
      <div className="flex flex-col gap-1 border-b border-line pb-3.5 text-sm leading-normal">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2
            id={id}
            ref={refDoNome}
            tabIndex={-1}
            className="font-heading text-lg font-semibold outline-none"
          >
            {paciente.paciente}
          </h2>
          <p className="ml-auto text-muted">
            Total a receber:{" "}
            <strong className="text-lg font-medium text-ink tabular-nums">
              {dinheiro(paciente.total)}
            </strong>
          </p>
        </div>
        <p>
          {paciente.proximaConsulta ? (
            <>
              <span className="text-muted">Próxima consulta:</span>{" "}
              {paciente.proximaConsulta}
            </>
          ) : (
            "Sem consulta marcada"
          )}
        </p>
      </div>

      <Atendimentos paciente={paciente} aoReceber={aoReceber} />

      {paciente.quitado ? (
        <p>Nenhum pagamento pendente. Não é preciso cobrar.</p>
      ) : (
        <Cobranca
          mensagem={paciente.mensagem}
          pessoal={paciente.situacao === "pessoal"}
          aoEnviar={aoEnviar}
          aoAlternarPessoal={aoAlternarPessoal}
        />
      )}

      <div className="flex flex-col gap-2 border-t border-line pt-3.5">
        <h3 className={TITULO_DO_BLOCO}>Histórico</h3>
        <ul className="flex flex-col gap-1.5 text-support text-muted">
          {paciente.historico.map(({ quando, texto }, i) => (
            <li key={paciente.historico.length - i}>
              <span className="font-medium text-ink tabular-nums">
                {quando}
              </span>{" "}
              {texto}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
