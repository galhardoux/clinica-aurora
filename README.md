# Clínica Aurora

Painel para a dona de uma clínica de estética fictícia: como está o mês e o que fazer a respeito. Em construção.

Feito com Next.js e Tailwind CSS, publicado na Vercel. Os dados são fictícios e ficam em `src/data/dados.json`.

## Rodar localmente

```bash
npm install
npm run dev
```

## Testes

```bash
npm test
```

Os cálculos ficam em `src/lib`, separados da interface. Faturamento é a soma dos atendimentos realizados **e** pagos, no mês em que aconteceram. "Hoje" vem do arquivo de dados (11/12/2026), não do relógio.
