import { useSyncExternalStore } from "react";

/** O mesmo ponto em que o `lg` do Tailwind começa. */
const CONSULTA = "(width >= 64rem)";

function assinar(avisar: () => void) {
  const lista = matchMedia(CONSULTA);
  lista.addEventListener("change", avisar);
  return () => lista.removeEventListener("change", avisar);
}

/** Há espaço para o menu ao lado do conteúdo? No servidor, supõe que sim. */
export const useTelaLarga = () =>
  useSyncExternalStore(
    assinar,
    () => matchMedia(CONSULTA).matches,
    () => true,
  );
