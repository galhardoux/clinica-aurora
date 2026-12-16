import type { Metadata } from "next";
import { AReceber } from "@/components/a-receber/AReceber";

export const metadata: Metadata = { title: "A receber" };

export default function Pagina() {
  return <AReceber />;
}
