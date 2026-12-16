import {
  Bar,
  BarChart,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type XAxisTickContentProps,
} from "recharts";
import { dinheiro, dinheiroCurto, emMil, emMilhares } from "@/lib/formato";
import type { MesNoGrafico } from "@/lib/paginaInicial";
import {
  CAMADA_DO_CARTAO,
  CartaoDoGrafico,
  type LinhaDoCartao,
} from "./CartaoDoGrafico";
import { useApagado } from "./useApagado";

const LARGURA = 64;
/** Espaço dos totais, acima das colunas. */
const TOPO = 28;
/** Menos que isso não comporta o valor dentro da coluna. */
const ALTURA_DO_TEXTO = 22;

const totalDe = ({ realizado, previsto, corrente }: MesNoGrafico) =>
  corrente ? `≈ ${emMil(emMilhares(realizado + previsto))}` : emMil(realizado);

/** Retângulo com os dois cantos de cima arredondados. */
const coluna = (x: number, y: number, l: number, a: number, raio: number) => {
  const r = Math.min(raio, a);
  return `M${x},${y + a}V${y + r}Q${x},${y} ${x + r},${y}H${x + l - r}Q${x + l},${y} ${x + l},${y + r}V${y + a}`;
};

function Realizado({ x, y, width, height, payload }: BarShapeProps) {
  const mes = payload as MesNoGrafico;
  const apagado = useApagado(mes.nome);
  const cor = mes.selecionado
    ? "fill-chart-current forced-colors:fill-[Highlight]"
    : "fill-chart-previous forced-colors:fill-[GrayText]";
  return (
    <>
      <path
        d={coluna(x, y, width, height, mes.corrente ? 3 : 6)}
        className={`transition-opacity duration-180 ${cor} ${apagado ? "opacity-45" : ""}`}
      />
      {mes.corrente && height >= ALTURA_DO_TEXTO && (
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          dominantBaseline="central"
          className={`text-support font-medium tabular-nums ${
            mes.selecionado && !apagado
              ? "fill-white forced-colors:fill-[HighlightText]"
              : "fill-ink forced-colors:fill-[Canvas]"
          }`}
        >
          {emMil(mes.realizado)}
        </text>
      )}
      {!mes.corrente && <Total mes={mes} x={x + width / 2} />}
    </>
  );
}

/** O tracejado diz que é projeção mesmo para quem não distingue as cores. */
function Previsto({ x, y, width, height, payload }: BarShapeProps) {
  const mes = payload as MesNoGrafico;
  const apagado = useApagado(mes.nome);
  if (!mes.corrente) return null;
  return (
    <>
      <path
        d={coluna(x + 0.5, y + 0.5, width - 1, Math.max(0, height - 0.5), 6)}
        strokeDasharray="3 3"
        className={`fill-chart-forecast stroke-primary-line transition-opacity duration-180 forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText] ${
          apagado ? "opacity-45" : ""
        }`}
      />
      <Total mes={mes} x={x + width / 2} />
    </>
  );
}

/** Os totais ficam na mesma linha, no alto do gráfico, para comparar de relance. */
const Total = ({ mes, x }: { mes: MesNoGrafico; x: number }) => (
  <text
    x={x}
    y={TOPO / 2}
    textAnchor="middle"
    dominantBaseline="central"
    className="fill-ink text-sm font-medium tabular-nums"
  >
    {totalDe(mes)}
  </text>
);

function NomeDoMes({
  x,
  y,
  payload,
  selecionado,
}: XAxisTickContentProps & { selecionado?: string }) {
  return (
    <text
      x={x}
      y={Number(y) + 8}
      textAnchor="middle"
      dominantBaseline="central"
      className={`text-body ${
        payload.value === selecionado ? "fill-ink font-semibold" : "fill-muted"
      }`}
    >
      {payload.value}
    </text>
  );
}

function detalhar({
  realizado,
  previsto,
  corrente,
  selecionado,
}: MesNoGrafico): LinhaDoCartao[] {
  const cor = selecionado ? "bg-chart-current" : "bg-chart-previous";
  if (!corrente) {
    return [{ nome: "Total", valor: dinheiro(realizado), cor }];
  }
  return [
    {
      nome: "Já entraram",
      valor: dinheiro(realizado),
      cor,
    },
    {
      nome: "Previsto",
      valor: `≈ ${dinheiroCurto(emMilhares(previsto))}`,
      cor: "border border-dashed border-primary-line bg-chart-forecast",
    },
  ];
}

export default function GraficoDeMeses({ itens }: { itens: MesNoGrafico[] }) {
  const selecionado = itens.find((m) => m.selecionado)?.nome;
  return (
    <BarChart
      responsive
      style={{ width: "100%", height: "100%" }}
      data={itens}
      margin={{ top: TOPO, right: 0, bottom: 0, left: 0 }}
      aria-label="Gráfico do faturamento por mês. Use as setas para os lados para ver cada mês."
      className="[&_svg]:rounded-md"
    >
      <XAxis
        dataKey="nome"
        interval={0}
        height={28}
        tickLine={false}
        axisLine={{ className: "stroke-line-strong" }}
        tick={(props: XAxisTickContentProps) => (
          <NomeDoMes {...props} selecionado={selecionado} />
        )}
      />
      <YAxis hide domain={[0, "dataMax"]} />
      <Bar
        dataKey="realizado"
        stackId="mes"
        barSize={LARGURA}
        shape={Realizado}
      />
      <Bar
        dataKey="previsto"
        stackId="mes"
        barSize={LARGURA}
        shape={Previsto}
      />
      <Tooltip
        cursor={false}
        isAnimationActive={false}
        position={{ x: 0, y: 0 }}
        wrapperStyle={CAMADA_DO_CARTAO}
        content={({ active, payload, coordinate }) => (
          <CartaoDoGrafico<MesNoGrafico>
            active={active}
            payload={payload}
            coordinate={coordinate}
            // Embaixo das colunas, para não cobrir a vizinha.
            className="-bottom-18 min-w-46 -translate-x-1/2"
            lugar={({ x }) => ({
              left: `clamp(6.5rem, ${x}px, calc(100% - 6.5rem))`,
            })}
            titulo={(m) => m.nome}
            linhas={detalhar}
          />
        )}
      />
    </BarChart>
  );
}
