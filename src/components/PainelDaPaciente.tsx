import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { PacienteNaFila } from "@/lib/aReceber";
import { diaMes, dinheiro, plural } from "@/lib/formato";
import { somar } from "@/lib/metricas";
import { FORMAS, type Evento, type Situacao } from "@/lib/registros";
import type { Consulta, FormaPagamento } from "@/lib/tipos";
import { EtiquetaDeStatus } from "./Fila";

const BOTAO =
  "inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-[15px] font-semibold";
const CONTORNO = `${BOTAO} border border-line-strong hover:border-primary hover:text-primary`;
const CHEIO = `${BOTAO} bg-primary text-white hover:bg-primary-hover`;

/** Cancelar devolve o foco ao botão que abriu a forma de pagamento. */
const idDoBotao = (itens: Consulta[]) =>
  itens.length > 1 ? "receber-tudo" : `receber-${itens[0].id}`;

type Props = {
  paciente: PacienteNaFila;
  historico: Evento[];
  aoReceber: (itens: Consulta[], forma: FormaPagamento) => void;
  aoMudarSituacao: (situacao: Situacao) => void;
};

export function PainelDaPaciente({
  paciente: p,
  historico,
  aoReceber,
  aoMudarSituacao,
}: Props) {
  const [recebendo, setRecebendo] = useState<Consulta[] | null>(null);
  // Um pagamento parcial muda a mensagem: o aviso só vale para a que foi copiada.
  const [copia, setCopia] = useState({ mensagem: "", aviso: "" });
  const nome = useRef<HTMLHeadingElement>(null);
  const focarNome = () => nome.current?.focus({ preventScroll: true });

  function cancelar(itens: Consulta[]) {
    flushSync(() => setRecebendo(null));
    document.getElementById(idDoBotao(itens))?.focus();
  }

  async function copiar() {
    const { mensagem } = p;
    let aviso = "Mensagem copiada.";
    try {
      await navigator.clipboard.writeText(mensagem);
    } catch {
      aviso = "Não deu para copiar. Selecione o texto da mensagem.";
    }
    setCopia({ mensagem, aviso });
  }

  return (
    <section
      aria-labelledby="paciente"
      className="rounded-2xl border border-line-strong bg-surface p-5 md:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2
            id="paciente"
            ref={nome}
            tabIndex={-1}
            className="font-heading text-2xl font-bold tracking-tight"
          >
            {p.paciente}
          </h2>
          <p className="mt-1 text-muted">{p.proximaConsulta}</p>
          <p className="mt-0.5 text-muted">
            Status: <EtiquetaDeStatus status={p.status} />
          </p>
        </div>
        <p className="md:text-right">
          <span className="block text-sm text-muted">Total em aberto</span>
          <span className="text-2xl font-semibold tracking-tight tabular-nums">
            {dinheiro(p.total)}
          </span>
        </p>
      </div>

      <h3 className="mt-7 text-sm font-medium text-muted">Atendimentos</h3>
      <ul className="mt-1">
        {p.itens.map(({ consulta: c, dias, forma }) => (
          <li
            key={c.id}
            className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line py-3"
          >
            <div className="min-w-48 flex-1">
              <p className="font-medium">{c.procedimento}</p>
              <p className="text-sm text-muted">
                {diaMes(c.data)} com {c.profissional}
                {!forma && `, há ${plural(dias, "dia", "dias")}`}
              </p>
            </div>
            <span className="font-semibold tabular-nums">
              {dinheiro(c.valor)}
            </span>
            {forma ? (
              <span className="text-sm text-success">
                Recebido ({forma}) <span aria-hidden="true">✓</span>
              </span>
            ) : (
              <button
                id={idDoBotao([c])}
                type="button"
                onClick={() => setRecebendo([c])}
                aria-label={`Marcar como recebido: ${c.procedimento} de ${diaMes(c.data)}`}
                className={CONTORNO}
              >
                Marcar como recebido
              </button>
            )}
          </li>
        ))}
      </ul>
      {p.abertos.length > 1 && !recebendo && (
        <button
          id={idDoBotao(p.abertos)}
          type="button"
          onClick={() => setRecebendo(p.abertos)}
          className={`mt-3 ${CONTORNO}`}
        >
          Receber tudo ({dinheiro(p.total)})
        </button>
      )}

      {recebendo && (
        <FormaDePagamento
          key={recebendo.map((i) => i.id).join()}
          itens={recebendo}
          aoCancelar={() => cancelar(recebendo)}
          aoRegistrar={(forma) => {
            aoReceber(recebendo, forma);
            setRecebendo(null);
            focarNome();
          }}
        />
      )}

      {p.mensagem ? (
        <>
          <h3 className="mt-8 text-sm font-medium text-muted">
            Mensagem pronta
          </h3>
          <p className="mt-2 rounded-xl bg-bg p-4 leading-relaxed select-text">
            {p.mensagem}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(p.mensagem)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => aoMudarSituacao("contatado")}
              className={CHEIO}
            >
              Enviar no WhatsApp
            </a>
            {p.status === "Para segunda" ? (
              <span className="inline-flex min-h-11 items-center px-2 font-medium">
                Ficou para a recepção ✓
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  aoMudarSituacao("segunda");
                  focarNome();
                }}
                className={CONTORNO}
              >
                Deixar para a recepção (segunda)
              </button>
            )}
            <button
              type="button"
              onClick={copiar}
              className={`${BOTAO} text-primary hover:bg-primary-soft`}
            >
              Copiar mensagem
            </button>
          </div>
          <p role="status" className="mt-2 text-sm font-medium empty:mt-0">
            {copia.mensagem === p.mensagem && copia.aviso}
          </p>
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-muted">
            {p.dica} No WhatsApp, você escolhe o contato antes de enviar.
          </p>
        </>
      ) : (
        <p className="mt-6">Tudo recebido desta paciente.</p>
      )}

      <h3 className="mt-8 text-sm font-medium text-muted">Histórico</h3>
      <ol className="mt-2 space-y-1.5 text-sm">
        {[...historico].reverse().map((e, i) => (
          <li key={historico.length - i}>
            <span className="font-semibold">Hoje, {e.hora}</span> {e.texto}
          </li>
        ))}
        {[...p.itens].reverse().map(({ consulta: c }) => (
          <li key={c.id} className="text-muted">
            <span className="font-semibold">{diaMes(c.data)}</span>{" "}
            {c.procedimento} sem pagamento registrado no dia
          </li>
        ))}
      </ol>
    </section>
  );
}

function FormaDePagamento({
  itens,
  aoCancelar,
  aoRegistrar,
}: {
  itens: Consulta[];
  aoCancelar: () => void;
  aoRegistrar: (forma: FormaPagamento) => void;
}) {
  const [forma, setForma] = useState<FormaPagamento | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const valor = dinheiro(somar(itens));

  useEffect(() => titulo.current?.focus(), []);

  return (
    <div
      role="group"
      aria-labelledby="forma"
      onKeyDown={(e) => e.key === "Escape" && aoCancelar()}
      className="mt-4 rounded-xl border border-primary p-4 md:p-5"
    >
      <h3
        id="forma"
        ref={titulo}
        tabIndex={-1}
        className="font-semibold"
      >
        Como foi pago?{" "}
        <span className="font-normal text-muted">
          {itens.length === 1
            ? itens[0].procedimento
            : `${itens.length} atendimentos`}
          , {valor}
        </span>
      </h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {FORMAS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === forma}
            onClick={() => setForma(f)}
            className="min-h-11 rounded-xl border border-line-strong px-4 text-[15px] hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-primary"
          >
            {f}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!forma}
          onClick={() => forma && aoRegistrar(forma)}
          className={`${CHEIO} disabled:cursor-not-allowed disabled:bg-line disabled:text-muted`}
        >
          Registrar {valor}
        </button>
        <button
          type="button"
          onClick={aoCancelar}
          className={`${BOTAO} text-primary hover:bg-primary-soft`}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
