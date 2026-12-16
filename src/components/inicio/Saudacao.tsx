"use client";

import { useSyncExternalStore } from "react";

function saudacaoDeAgora() {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

const semAssinatura = () => () => {};

/** A página é gerada no servidor, que não sabe que horas são para a Helena. */
export const Saudacao = () =>
  `${useSyncExternalStore(semAssinatura, saudacaoDeAgora, () => "Olá")}, Helena`;
