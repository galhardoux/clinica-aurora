"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAvisar } from "@/components/casca/Avisos";
import { Indicador, Indicadores } from "@/components/comum/Indicadores";
import {
  desfazerRegistros,
  salvarRegistros,
  useRegistros,
} from "@/components/comum/useRegistros";
import { montarAReceber, type Filtro } from "@/lib/aReceber";
import { base } from "@/lib/dados";
import {
  alternarCobrancaPessoal,
  marcarContatado,
  registrarPagamento,
  type Acao,
} from "@/lib/registros";
import { Filtros } from "./Filtros";
import { ListaDePacientes } from "./ListaDePacientes";
import { PainelDoPaciente } from "./PainelDoPaciente";

/**
 * O Next guarda a tela ao trocar de rota. Quem volta começa de novo pelo paciente
 * com a consulta mais próxima, sem um pagamento pela metade.
 */
export function AReceber() {
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((v) => v + 1), []);
  return <ListaDeCobranca key={visita} />;
}

function ListaDeCobranca() {
  const { registros } = useRegistros();
  const avisar = useAvisar();
  const [filtro, setFiltro] = useState<Filtro>("consulta");
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const nome = useRef<HTMLHeadingElement>(null);

  const visao = useMemo(
    () => montarAReceber(base.consultas, base.hoje, registros),
    [registros],
  );
  const lista = visao.listas[filtro];
  // Uma ação pode tirar o paciente do filtro. O painel continua nele, para ninguém
  // cobrar o próximo da lista por engano.
  const paciente =
    visao.listas.todos.find((p) => p.paciente === escolhido) ?? lista[0];

  function aplicar({ registros: novos, aviso }: Acao) {
    flushSync(() => {
      setEscolhido(paciente.paciente);
      salvarRegistros(novos);
    });
    avisar(aviso, () => desfazerRegistros(registros, novos));
  }

  function escolher(novo: string) {
    flushSync(() => setEscolhido(novo));
    // Em telas estreitas, o painel fica abaixo da lista.
    if (matchMedia("(width < 64rem)").matches) {
      nome.current?.focus({ preventScroll: true });
      nome.current?.scrollIntoView({ block: "start" });
    }
  }

  return (
    <>
      <h1 className="mb-2 font-heading text-2xl leading-[1.35] font-semibold text-balance sm:text-[1.75rem] sm:leading-[1.35]">
        {visao.titulo}
      </h1>
      <p>{visao.texto}</p>

      <Indicadores className="mt-6">
        {visao.indicadores.map(({ rotulo, valor, apoio }) => (
          <Indicador key={rotulo} rotulo={rotulo} valor={valor}>
            {apoio}
          </Indicador>
        ))}
      </Indicadores>

      <Filtros
        filtros={visao.filtros}
        ativo={filtro}
        aoEscolher={(novo) => {
          setFiltro(novo);
          setEscolhido(null);
        }}
      />
      <p className="mb-3 text-support text-muted">{visao.ordem[filtro]}</p>

      <div className="grid overflow-hidden rounded-2xl border border-line bg-surface lg:min-h-142 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]">
        <ListaDePacientes
          key={filtro}
          pacientes={lista}
          escolhido={paciente?.paciente}
          vazio={visao.vazio[filtro]}
          aoEscolher={escolher}
        />
        {paciente ? (
          <PainelDoPaciente
            key={paciente.paciente}
            refDoNome={nome}
            paciente={paciente}
            aoReceber={(itens, partes) => {
              aplicar(registrarPagamento(registros, itens, partes, base.hoje));
              nome.current?.focus({ preventScroll: true });
            }}
            aoEnviar={() =>
              aplicar(marcarContatado(registros, paciente.paciente, base.hoje))
            }
            aoAlternarPessoal={() =>
              aplicar(
                alternarCobrancaPessoal(
                  registros,
                  paciente.paciente,
                  base.hoje,
                ),
              )
            }
          />
        ) : (
          <p className="px-5 py-4 text-muted">Nenhum paciente nesta lista.</p>
        )}
      </div>
    </>
  );
}
