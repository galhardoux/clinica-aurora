import type { Metadata } from "next";
import { PaginaInicial } from "@/components/inicio/PaginaInicial";

// O modelo de título do layout só vale para as rotas abaixo dele.
export const metadata: Metadata = { title: "Página inicial · Clínica Aurora" };

export default function Pagina() {
  return <PaginaInicial />;
}
