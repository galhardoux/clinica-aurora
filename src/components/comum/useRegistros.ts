"use client";

import { useMemo, useSyncExternalStore } from "react";
import { base } from "@/lib/dados";
import { aplicarPagamentos } from "@/lib/receber";
import { lerRegistros, SEM_REGISTROS, type Registros } from "@/lib/registros";

const CHAVE = "clinica-aurora:registros";

let atual: Registros | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

function ler(): Registros {
  if (atual === null) {
    try {
      atual = lerRegistros(localStorage.getItem(CHAVE));
    } catch {
      atual = SEM_REGISTROS;
    }
  }
  return atual;
}

/** Sem armazenamento no navegador, tudo funciona e só não sobrevive ao recarregar. */
export function salvarRegistros(novos: Registros) {
  atual = novos;
  try {
    if (novos === SEM_REGISTROS) localStorage.removeItem(CHAVE);
    else localStorage.setItem(CHAVE, JSON.stringify(novos));
  } catch {}
  avisar();
}

/** Volta atrás, a menos que outra ação ou outra aba já tenha mudado os registros. */
export function desfazerRegistros(
  antes: Registros,
  depois: Registros,
): boolean {
  if (ler() !== depois) return false;
  salvarRegistros(antes);
  return true;
}

/** Mudança feita em outra aba. */
function aoMudarEmOutraAba(evento: StorageEvent) {
  if (evento.key !== CHAVE && evento.key !== null) return;
  atual = lerRegistros(evento.newValue);
  avisar();
}

function assinar(ouvinte: () => void) {
  if (ouvintes.size === 0)
    window.addEventListener("storage", aoMudarEmOutraAba);
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size === 0)
      window.removeEventListener("storage", aoMudarEmOutraAba);
  };
}

/** Os registros e as consultas já com os pagamentos aplicados. */
export function useRegistros() {
  const registros = useSyncExternalStore(assinar, ler, () => SEM_REGISTROS);
  const consultas = useMemo(
    () => aplicarPagamentos(base.consultas, registros.pagamentos),
    [registros.pagamentos],
  );
  return { registros, consultas };
}
