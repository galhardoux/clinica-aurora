export type Status = "realizada" | "agendada" | "cancelada" | "faltou";

export type FormaPagamento =
  | "Pix"
  | "Cartão de crédito"
  | "Cartão de débito"
  | "Dinheiro";

export type Consulta = {
  id: string;
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM */
  hora: string;
  paciente: string;
  procedimento: string;
  profissional: string;
  valor: number;
  status: Status;
  pago: boolean;
  forma_pagamento: FormaPagamento | null;
  origem: string;
};

export type Base = {
  clinica: string;
  /** Data de referência do painel. Nunca usamos o relógio do computador. */
  hoje: string;
  consultas: Consulta[];
};
