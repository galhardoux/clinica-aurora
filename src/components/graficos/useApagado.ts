import { useActiveTooltipLabel } from "recharts";

/** Com um item em foco, os outros recuam. */
export function useApagado(nome: string) {
  const emFoco = useActiveTooltipLabel();
  return emFoco !== undefined && emFoco !== nome;
}
