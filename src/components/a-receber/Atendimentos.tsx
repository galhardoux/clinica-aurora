import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { botao } from "@/components/comum/estilos";
import { Icone } from "@/components/comum/Icone";
import type { ItemDoPaciente, PacienteNaLista } from "@/lib/aReceber";
import { diaMes, dinheiro } from "@/lib/formato";
import type { Parte } from "@/lib/pagamento";
import type { Consulta } from "@/lib/tipos";
import { ComoFoiPago } from "./ComoFoiPago";
import { LINHA_DO_ATENDIMENTO, TITULO_DO_BLOCO } from "./estilos";

export function Atendimentos({
  paciente: { itens, abertos, total },
  aoReceber,
}: {
  paciente: PacienteNaLista;
  aoReceber: (itens: Consulta[], partes: Parte[]) => void;
}) {
  const [aberta, setAberta] = useState(false);
  // Fica guardado depois de fechar, para o texto não sumir durante a animação.
  const [recebendo, setRecebendo] = useState<Consulta[]>([]);
  const [vez, setVez] = useState(0);
  const gaveta = useRef<HTMLDivElement>(null);
  const quemAbriu = useRef<HTMLButtonElement>(null);

  function abrir(escolhidos: Consulta[], botaoClicado: HTMLButtonElement) {
    quemAbriu.current = botaoClicado;
    flushSync(() => {
      setRecebendo(escolhidos);
      setVez(vez + 1);
      setAberta(true);
    });
    gaveta.current?.querySelector("button")?.focus({ preventScroll: true });
  }

  return (
    <div className="flex flex-col gap-2 border-b border-line pb-3.5">
      <div className={LINHA_DO_ATENDIMENTO}>
        <h3 className={TITULO_DO_BLOCO}>
          {itens.length > 1 ? "Atendimentos" : "Atendimento"}
        </h3>
        <span aria-hidden="true" className={TITULO_DO_BLOCO}>
          Valor
        </span>
      </div>
      <ul className="divide-y divide-line">
        {itens.map((item) => (
          <Atendimento
            key={item.consulta.id}
            item={item}
            aoReceber={(e) => abrir([item.consulta], e.currentTarget)}
          />
        ))}
      </ul>
      {abertos.length > 1 && (
        <div className="mt-1 border-t border-line pt-3">
          <button
            type="button"
            onClick={(e) => abrir(abertos, e.currentTarget)}
            className={botao.terciario}
          >
            Receber tudo ({dinheiro(total)})
          </button>
        </div>
      )}

      <div
        ref={gaveta}
        className={`grid duration-300 ease-padrao ${
          aberta
            ? "grid-rows-[1fr] transition-[grid-template-rows,opacity]"
            : "invisible grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity,visibility]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          {recebendo.length > 0 && (
            <ComoFoiPago
              key={vez}
              itens={recebendo}
              aoRegistrar={(partes) => {
                setAberta(false);
                aoReceber(recebendo, partes);
              }}
              aoCancelar={() => {
                setAberta(false);
                quemAbriu.current?.focus({ preventScroll: true });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Atendimento({
  item: { consulta, detalhe, recebido },
  aoReceber,
}: {
  item: ItemDoPaciente;
  aoReceber: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  const { procedimento, data, valor } = consulta;
  return (
    <li
      className={`${LINHA_DO_ATENDIMENTO} py-3 text-sm leading-normal first:pt-2 last:pb-0`}
    >
      <span className="self-end font-medium">{procedimento}</span>
      <span className="self-end font-medium whitespace-nowrap tabular-nums">
        {dinheiro(valor)}
      </span>
      <span className="col-span-2 row-start-2 self-start text-muted">
        {detalhe}
      </span>
      <div className="flex min-h-11 items-center max-xl:col-span-2 max-xl:row-start-3 max-xl:mt-2.5 xl:col-start-3 xl:row-span-2 xl:row-start-1">
        {recebido ? (
          <p className="flex items-center gap-2 font-medium text-success">
            <Icone nome="confirmar" />
            <span>
              Recebido
              <span className="block text-support font-normal text-muted">
                {recebido}
              </span>
            </span>
          </p>
        ) : (
          <button
            type="button"
            aria-label={`Marcar como recebido: ${procedimento} de ${diaMes(data)}, ${dinheiro(valor)}`}
            onClick={aoReceber}
            className={`${botao.secundario} w-full text-body whitespace-nowrap`}
          >
            <Icone nome="confirmar" />
            Marcar como recebido
          </button>
        )}
      </div>
    </li>
  );
}
