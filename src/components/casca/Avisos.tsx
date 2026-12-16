"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const DURACAO = 6000;
/** Com algo a desfazer, a decisão precisa de mais tempo. */
const DURACAO_COM_DESFAZER = 8000;

/** Devolve falso quando já não dá para voltar atrás. */
type Desfazer = () => boolean;
type Aviso = { texto: string; desfazer?: Desfazer };
type Avisar = (texto: string, desfazer?: Desfazer) => void;

const Contexto = createContext<Avisar>(() => {});

/** Mostra uma confirmação no rodapé, com a opção de desfazer. */
export const useAvisar = () => use(Contexto);

/** Aviso das partes do sistema que ainda não existem. */
export function useForaDoPrototipo() {
  const avisar = useAvisar();
  return (modulo: string) =>
    avisar(`O módulo ${modulo} será construído em breve.`);
}

export function Avisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [anuncio, setAnuncio] = useState("");

  const avisar = useCallback<Avisar>((texto, desfazer) => {
    setAviso({ texto, desfazer });
    setAnuncio(texto);
  }, []);

  return (
    <Contexto value={avisar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-9 flex justify-center px-4">
        <p role="status" className="sr-only">
          {anuncio}
        </p>
        {aviso && (
          <Cartao
            aviso={aviso}
            aoDesfazer={(desfez) =>
              desfez
                ? setAnuncio("Ação desfeita.")
                : avisar("Não deu para desfazer: os registros já mudaram.")
            }
            aoSair={() => setAviso(null)}
          />
        )}
      </div>
    </Contexto>
  );
}

const BOTAO =
  "min-h-11 flex-none rounded-lg px-3 font-semibold transition-colors hover:bg-white/12 focus-visible:outline-white";

function Cartao({
  aviso,
  aoDesfazer,
  aoSair,
}: {
  aviso: Aviso;
  aoDesfazer: (desfez: boolean) => void;
  aoSair: () => void;
}) {
  // Guarda qual aviso está saindo: um novo, no meio da saída, entra de novo.
  const [saindo, setSaindo] = useState<Aviso | null>(null);
  const [lendo, setLendo] = useState(false);
  const focoAnterior = useRef<HTMLElement | null>(null);
  const estaSaindo = saindo === aviso;
  const { desfazer } = aviso;

  useEffect(() => {
    if (lendo || estaSaindo) return;
    const prazo = aviso.desfazer ? DURACAO_COM_DESFAZER : DURACAO;
    const t = setTimeout(() => setSaindo(aviso), prazo);
    return () => clearTimeout(t);
  }, [aviso, lendo, estaSaindo]);

  function fechar() {
    setSaindo(aviso);
    focoAnterior.current?.focus({ preventScroll: true });
  }

  return (
    <div
      onMouseEnter={() => setLendo(true)}
      onMouseLeave={() => setLendo(false)}
      onFocus={(e) => {
        setLendo(true);
        if (!e.currentTarget.contains(e.relatedTarget)) {
          focoAnterior.current = e.relatedTarget as HTMLElement | null;
        }
      }}
      onBlur={() => setLendo(false)}
      onAnimationEnd={() => estaSaindo && aoSair()}
      className={`pointer-events-auto flex min-h-14 max-w-full items-center gap-1 rounded-xl border border-transparent bg-ink py-1.5 pr-2 pl-5 text-body text-white ${
        estaSaindo ? "animate-descer" : "animate-subir"
      }`}
    >
      <span aria-hidden="true" className="mr-1">
        {aviso.texto}
      </span>
      {desfazer && (
        <button
          type="button"
          onClick={() => {
            aoDesfazer(desfazer());
            fechar();
          }}
          className={`${BOTAO} underline underline-offset-3`}
        >
          Desfazer
        </button>
      )}
      <button type="button" onClick={fechar} className={BOTAO}>
        Fechar
      </button>
    </div>
  );
}
