import type { Metadata } from "next";
import { VisaoGeral } from "@/components/VisaoGeral";

export const metadata: Metadata = { title: "Visão geral · Clínica Aurora" };

export default function Pagina() {
  return <VisaoGeral />;
}
