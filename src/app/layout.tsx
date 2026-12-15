import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Cabecalho } from "@/components/Cabecalho";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Clínica Aurora",
  description: "Como está o mês da clínica e o que fazer a respeito.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${jakarta.variable} antialiased`}
    >
      <body className="min-h-dvh font-sans">
        <Cabecalho />
        {children}
      </body>
    </html>
  );
}
