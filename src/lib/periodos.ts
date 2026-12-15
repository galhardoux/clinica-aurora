/** Datas como texto AAAA-MM-DD: comparam em ordem alfabética e não dependem de fuso. */

export type Intervalo = {
  inicio: string;
  fim: string;
  /** Verdadeiro quando o mês ainda está em andamento. */
  parcial: boolean;
};

const doisDigitos = (n: number) => String(n).padStart(2, "0");

function ultimoDia(mes: string): number {
  const [ano, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, m, 0)).getUTCDate();
}

export function mesDe(data: string): string {
  return data.slice(0, 7);
}

export function mesAnterior(mes: string): string {
  const [ano, m] = mes.split("-").map(Number);
  return m === 1 ? `${ano - 1}-12` : `${ano}-${doisDigitos(m - 1)}`;
}

/** Mês inteiro, ou do dia 1 até hoje quando é o mês corrente. */
export function intervaloDoMes(mes: string, hoje: string): Intervalo {
  const parcial = mes === mesDe(hoje);
  return {
    inicio: `${mes}-01`,
    fim: parcial ? hoje : `${mes}-${doisDigitos(ultimoDia(mes))}`,
    parcial,
  };
}

/**
 * Comparação justa: um mês em andamento compara com os mesmos dias do mês
 * anterior; um mês fechado compara com o mês anterior inteiro.
 */
export function intervaloComparavel(mes: string, hoje: string): Intervalo {
  const anterior = mesAnterior(mes);
  const atual = intervaloDoMes(mes, hoje);
  const limite = ultimoDia(anterior);
  const dia = atual.parcial ? Math.min(Number(hoje.slice(8)), limite) : limite;
  return {
    inicio: `${anterior}-01`,
    fim: `${anterior}-${doisDigitos(dia)}`,
    parcial: atual.parcial,
  };
}

export function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);
}
