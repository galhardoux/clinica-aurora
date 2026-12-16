import {
  Bar,
  BarChart,
  Tooltip,
  useChartWidth,
  XAxis,
  YAxis,
  type BarShapeProps,
  type YAxisTickContentProps,
} from "recharts";
import { Icone } from "@/components/comum/Icone";
import { dinheiro, emMil } from "@/lib/formato";
import type { CanalNoGrafico, Variacao } from "@/lib/paginaInicial";
import { CAMADA_DO_CARTAO, CartaoDoGrafico } from "./CartaoDoGrafico";
import { useApagado } from "./useApagado";

/** Abaixo desta largura, o nome do canal sobe para cima das barras (26rem). */
const ESTREITO = 416;
const NOME = 118;
const VARIACAO = 72;
const VALOR = 66;

const ESTILO = {
  atual: {
    barra: "fill-chart-current forced-colors:fill-[Highlight]",
    texto: "fill-ink font-medium",
  },
  anterior: {
    barra: "fill-chart-previous forced-colors:fill-[GrayText]",
    texto: "fill-muted",
  },
};

const COR_DA_VARIACAO = {
  alta: "fill-success",
  queda: "fill-danger",
  igual: "fill-ink",
};

function Barra({
  x,
  y,
  width,
  height,
  payload,
  serie,
}: BarShapeProps & { serie: keyof typeof ESTILO }) {
  const canal = payload as CanalNoGrafico;
  const apagado = useApagado(canal.nome);
  return (
    <>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={3}
        className={`transition-opacity duration-180 ${ESTILO[serie].barra} ${
          apagado ? "opacity-45" : ""
        }`}
      />
      <text
        x={x + width + 8}
        y={y + height / 2}
        dominantBaseline="central"
        className={`text-support tabular-nums ${ESTILO[serie].texto}`}
      >
        {emMil(canal[serie] ?? 0)}
      </text>
    </>
  );
}

/** O nome à esquerda e a variação à direita, na mesma linha das barras. */
function RotulosDoCanal({
  y,
  payload,
  itens,
}: YAxisTickContentProps & { itens: CanalNoGrafico[] }) {
  const largura = useChartWidth() ?? 0;
  const canal = itens.find((c) => c.nome === payload.value);
  if (!canal) return null;
  const meio = Number(y);
  return (
    <>
      <text
        x={0}
        y={largura < ESTREITO ? meio - 30 : meio}
        dominantBaseline="central"
        className="fill-ink text-body"
      >
        {canal.nome}
      </text>
      {canal.anterior !== null && (
        <VariacaoDoCanal
          variacao={canal.variacao}
          x={largura - VARIACAO}
          y={meio}
        />
      )}
    </>
  );
}

function VariacaoDoCanal({
  variacao,
  x,
  y,
}: {
  variacao: Variacao | null;
  x: number;
  y: number;
}) {
  const temSeta = variacao !== null && variacao.direcao !== "igual";
  return (
    <g className={variacao ? COR_DA_VARIACAO[variacao.direcao] : "fill-muted"}>
      {temSeta && (
        <g
          transform={
            variacao.direcao === "queda"
              ? `rotate(180 ${x + 5} ${y})`
              : undefined
          }
        >
          <Icone nome="seta" x={x - 5} y={y - 10} fill="inherit" />
        </g>
      )}
      <text
        x={temSeta ? x + 15 : x}
        y={y}
        dominantBaseline="central"
        className="text-sm font-semibold tabular-nums"
      >
        {variacao?.quanto ?? "–"}
      </text>
    </g>
  );
}

/** Reserva o espaço dos textos, para o item responder ao mouse na linha inteira. */
function EixoDosValores({ comVariacao }: { comVariacao: boolean }) {
  const largura = useChartWidth() ?? 0;
  return (
    <XAxis
      type="number"
      hide
      domain={[0, "dataMax"]}
      padding={{
        left: largura < ESTREITO ? 0 : NOME,
        right: VALOR + 16 + (comVariacao ? VARIACAO : 0),
      }}
    />
  );
}

const comSinal = (valor: number) =>
  `${valor < 0 ? "−" : "+"}${dinheiro(Math.abs(valor))}`;

export default function GraficoDeCanais({
  itens,
  mesAtual,
  mesAnterior,
}: {
  itens: CanalNoGrafico[];
  mesAtual: string;
  /** Sem mês anterior, o gráfico mostra só uma barra por canal. */
  mesAnterior: string | null;
}) {
  return (
    <BarChart
      responsive
      style={{ width: "100%", height: "100%" }}
      layout="vertical"
      data={itens}
      barGap={6}
      margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      aria-label="Gráfico do faturamento por canal. Use as setas para os lados para ver cada canal."
      className="[&_svg]:rounded-md"
    >
      <EixoDosValores comVariacao={mesAnterior !== null} />
      <YAxis
        type="category"
        dataKey="nome"
        mirror
        axisLine={false}
        tickLine={false}
        interval={0}
        tick={(props: YAxisTickContentProps) => (
          <RotulosDoCanal {...props} itens={itens} />
        )}
      />
      <Bar
        dataKey="atual"
        barSize={12}
        shape={(props: BarShapeProps) => <Barra {...props} serie="atual" />}
      />
      {mesAnterior && (
        <Bar
          dataKey="anterior"
          barSize={12}
          shape={(props: BarShapeProps) => (
            <Barra {...props} serie="anterior" />
          )}
        />
      )}
      <Tooltip
        cursor={false}
        isAnimationActive={false}
        position={{ x: 0, y: 0 }}
        wrapperStyle={CAMADA_DO_CARTAO}
        content={({ active, payload, coordinate }) => (
          <CartaoDoGrafico<CanalNoGrafico>
            active={active}
            payload={payload}
            coordinate={coordinate}
            className="-right-2 min-w-49 -translate-y-1/2 xl:right-auto xl:left-full"
            lugar={({ y }) => ({ top: y })}
            titulo={(c) => c.nome}
            linhas={({ atual, anterior }) => [
              {
                nome: mesAtual,
                valor: dinheiro(atual),
                cor: "bg-chart-current",
              },
              ...(mesAnterior && anterior !== null
                ? [
                    {
                      nome: mesAnterior,
                      valor: dinheiro(anterior),
                      cor: "bg-chart-previous",
                    },
                    { nome: "Diferença", valor: comSinal(atual - anterior) },
                  ]
                : []),
            ]}
          />
        )}
      />
    </BarChart>
  );
}
