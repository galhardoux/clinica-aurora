import { useAvisar } from "@/components/casca/Avisos";
import { botao } from "@/components/comum/estilos";
import { Icone } from "@/components/comum/Icone";
import { TITULO_DO_BLOCO } from "./estilos";

export function Cobranca({
  mensagem,
  pessoal,
  aoEnviar,
  aoAlternarPessoal,
}: {
  mensagem: string;
  pessoal: boolean;
  aoEnviar: () => void;
  aoAlternarPessoal: () => void;
}) {
  const avisar = useAvisar();

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensagem);
      avisar("Mensagem copiada.");
    } catch {
      avisar("Não deu para copiar. Selecione o texto da mensagem.");
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h3 className={TITULO_DO_BLOCO}>Mensagem pronta</h3>
        <p className="rounded-xl border border-line p-4 text-sm leading-normal text-ink-soft">
          {mensagem}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {/* Os dados não têm telefone: a Helena escolhe o contato no WhatsApp. */}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
          target="_blank"
          rel="noopener"
          onClick={aoEnviar}
          className={botao.primario}
        >
          Enviar no WhatsApp
        </a>
        <button
          type="button"
          aria-pressed={pessoal}
          onClick={aoAlternarPessoal}
          className={botao.secundario}
        >
          {pessoal && <Icone nome="confirmar" />}
          Cobrar pessoalmente
        </button>
        <button type="button" onClick={copiar} className={botao.terciario}>
          Copiar mensagem
        </button>
      </div>
    </>
  );
}
