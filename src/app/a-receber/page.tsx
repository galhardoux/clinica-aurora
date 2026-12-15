import type { Metadata } from "next";
import { AReceber } from "@/components/AReceber";

export const metadata: Metadata = { title: "A receber · Clínica Aurora" };

export default function Pagina() {
  return <AReceber />;
}
