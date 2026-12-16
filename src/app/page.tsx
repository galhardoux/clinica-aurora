import type { Metadata } from "next";
import { PaginaInicial } from "@/components/inicio/PaginaInicial";

export const metadata: Metadata = { title: "Página inicial" };

export default function Pagina() {
  return <PaginaInicial />;
}
