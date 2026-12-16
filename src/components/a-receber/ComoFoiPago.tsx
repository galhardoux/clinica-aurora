import { useId, useState } from "react";
import { botao } from "@/components/comum/estilos";
import { Icone } from "@/components/comum/Icone";
import { dinheiro } from "@/lib/formato";
import { somar } from "@/lib/metricas";
import {
  alternarForma,
  conferir,
  digitarValor,
  FORMAS,
  lerCentavos,
  mudarParcelas,
  opcoesDeParcelas,
  type Parte,
} from "@/lib/pagamento";
import type { Consulta, FormaPagamento } from "@/lib/tipos";

/** Largura a partir da qual forma, valor e parcelas cabem na mesma linha. */
const COLUNAS =
  "grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-x-3 gap-y-2 @max-[18rem]:grid-cols-1 @min-[35rem]:grid-cols-[minmax(0,1fr)_148px_204px]";

const CAMPO =
  "min-h-11 w-full min-w-0 rounded-[10px] border border-field bg-surface text-sm";

/** Pagamento em uma forma ou combinado, com parcelas no crédito. */
export function ComoFoiPago({
  itens,
  aoRegistrar,
  aoCancelar,
}: {
  itens: Consulta[];
  aoRegistrar: (partes: Parte[]) => void;
  aoCancelar: () => void;
}) {
  const id = useId();
  const idDaConferencia = useId();
  const [partes, setPartes] = useState<Parte[]>([]);

  const valor = somar(itens);
  const total = Math.round(valor * 100);
  const { pronto, erro, texto } = conferir(partes, total);
  const combinado = partes.length > 1;
  const noCredito = partes.some((p) => p.forma === "Cartão de crédito");

  return (
    <div
      role="group"
      aria-labelledby={id}
      className="@container mt-2 flex flex-col gap-3 rounded-xl bg-subtle px-4 pt-3.5 pb-4"
    >
      <div>
        <p id={id} className="font-medium">
          {itens.length > 1
            ? `Como foram pagos os ${itens.length} atendimentos`
            : `Como foi pago ${itens[0].procedimento}`}{" "}
          ({dinheiro(valor)})?
        </p>
        <p className="text-support text-muted">
          Se foi combinado, escolha mais de uma forma.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FORMAS.map((forma) => (
          <button
            key={forma}
            type="button"
            aria-pressed={partes.some((p) => p.forma === forma)}
            onClick={() => setPartes(alternarForma(partes, forma, total))}
            className="min-h-11 rounded-xl border border-line-strong bg-surface px-3.5 font-medium transition hover:border-primary active:scale-98 aria-pressed:border-primary aria-pressed:text-primary aria-pressed:inset-ring aria-pressed:inset-ring-primary motion-reduce:active:scale-100"
          >
            {forma}
          </button>
        ))}
      </div>

      {(combinado || noCredito) && (
        <div className="flex flex-col gap-2">
          <div
            aria-hidden="true"
            className={`${COLUNAS} text-support font-medium text-muted @max-[35rem]:hidden`}
          >
            <span>Forma</span>
            <span>{combinado && "Valor"}</span>
            <span>{noCredito && "Parcelas"}</span>
          </div>
          {partes.map((parte) => (
            <LinhaDaForma
              key={parte.forma}
              parte={parte}
              combinado={combinado}
              idDaConferencia={idDaConferencia}
              aoDigitar={(centavos) =>
                setPartes(digitarValor(partes, parte.forma, centavos, total))
              }
              aoParcelar={(parcelas) =>
                setPartes(mudarParcelas(partes, parte.forma, parcelas))
              }
            />
          ))}
          <p
            id={idDaConferencia}
            className={`text-support ${erro ? "text-danger" : "text-muted"}`}
          >
            {texto}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!pronto}
          onClick={() => aoRegistrar(partes)}
          className={botao.primario}
        >
          Registrar {dinheiro(valor)}
        </button>
        <button type="button" onClick={aoCancelar} className={botao.terciario}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function LinhaDaForma({
  parte: { forma, centavos, parcelas },
  combinado,
  idDaConferencia,
  aoDigitar,
  aoParcelar,
}: {
  parte: Parte;
  combinado: boolean;
  idDaConferencia: string;
  aoDigitar: (centavos: number) => void;
  aoParcelar: (parcelas: number) => void;
}) {
  return (
    <div className={`${COLUNAS} animate-surgir`}>
      <span className="text-sm font-medium @max-[35rem]:col-span-full">
        {forma}
      </span>
      {combinado && (
        <CampoDeValor
          forma={forma}
          centavos={centavos}
          idDaConferencia={idDaConferencia}
          aoDigitar={aoDigitar}
        />
      )}
      {forma === "Cartão de crédito" && (
        <SeletorDeParcelas
          centavos={centavos}
          parcelas={parcelas}
          aoParcelar={aoParcelar}
          className={`@min-[35rem]:col-start-3 ${
            combinado ? "" : "@max-[35rem]:col-span-full"
          }`}
        />
      )}
    </div>
  );
}

function SeletorDeParcelas({
  centavos,
  parcelas,
  aoParcelar,
  className,
}: {
  centavos: number;
  parcelas: number;
  aoParcelar: (parcelas: number) => void;
  className: string;
}) {
  return (
    <span className={`relative ${className}`}>
      <select
        aria-label="Parcelas no cartão de crédito"
        value={parcelas}
        onChange={(e) => aoParcelar(Number(e.target.value))}
        className={`${CAMPO} seletor peer pr-9 pl-3 tabular-nums transition-colors hover:border-primary open:border-primary`}
      >
        {opcoesDeParcelas(centavos).map((opcao) => (
          <option key={opcao.parcelas} value={opcao.parcelas}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
      {/* Para baixo quando fechado, para cima quando aberto. */}
      <Icone
        nome="seta"
        className="pointer-events-none absolute top-3 right-2.5 rotate-180 text-icon transition-transform duration-200 ease-padrao peer-open:rotate-0 peer-open:text-primary"
      />
    </span>
  );
}

const semCifrao = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: centavos % 100 ? 2 : 0,
  });

function CampoDeValor({
  forma,
  centavos,
  idDaConferencia,
  aoDigitar,
}: {
  forma: FormaPagamento;
  centavos: number;
  idDaConferencia: string;
  aoDigitar: (centavos: number) => void;
}) {
  // Enquanto digita, vale o texto como está. Ao sair do campo, volta a valer o número.
  const [texto, setTexto] = useState<string | null>(null);

  return (
    <label
      className={`${CAMPO} flex items-center gap-1.5 px-3 text-muted focus-within:border-primary focus-within:outline-2 focus-within:outline-primary`}
    >
      R$
      <input
        type="text"
        inputMode="decimal"
        maxLength={12}
        autoComplete="off"
        aria-label={`Valor em ${forma}`}
        aria-describedby={idDaConferencia}
        value={texto ?? semCifrao(centavos)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const digitado = e.target.value.replace(/[^\d.,]/g, "");
          setTexto(digitado);
          aoDigitar(lerCentavos(digitado));
        }}
        onBlur={() => setTexto(null)}
        className="min-h-10 w-full min-w-0 font-medium text-ink tabular-nums outline-none"
      />
    </label>
  );
}
