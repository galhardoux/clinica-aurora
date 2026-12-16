# Clínica Aurora

Duas telas para a Dra. Helena, dona de uma clínica de estética fictícia:

- [Página inicial](https://clinica-aurora-ashy.vercel.app): como está o mês, em 1 minuto.
- [A receber](https://clinica-aurora-ashy.vercel.app/a-receber): quem cobrar e por onde começar.

## Por que esse problema

A clínica tem R$ 64,1 mil em 42 atendimentos já realizados e não pagos. É mais de seis vezes a queda de faturamento de outubro para novembro.

Comparei cinco problemas por impacto, confiança e facilidade de resolver. A queda do canal Indicação chamava mais atenção, mas ele já se recuperou em dezembro. O dinheiro em aberto continua lá, e a Helena pode agir hoje: 19 das 34 pacientes que devem têm consulta marcada e somam R$ 36,7 mil. Dá para resolver na recepção, sem ligação de cobrança.

## Como usei a IA

Usei o Claude na análise dos dados, nas opções de tela, no código e nos testes. As escolhas foram minhas:

- A IA recomendou A receber logo na primeira análise. Só aceitei depois de comparar com os outros quatro problemas.
- Pedi para avaliar as telas pelo momento da Helena, sexta à noite e cansada. Daí veio o “Cobrar pessoalmente”, para separar quem ela prefere abordar na clínica em vez de mandar mensagem.
- O pagamento é por atendimento, mas a conversa é com a paciente. Por isso a lista mostra uma linha e uma mensagem por pessoa.

A IA também errou. Contou 23 pessoas onde eram 21, e o painel trocava de paciente sozinho depois de algumas ações. Por isso os cálculos têm testes, e outro agente, que não participou da construção, revisou a primeira versão do código.

## Limites

Só as duas telas do desafio funcionam. Os outros itens do menu avisam que ainda serão construídos. Não há servidor: o que a Helena registra fica só no navegador dela. Os dados não têm telefone, então o contato é escolhido no WhatsApp. O próximo passo seria cuidar das 21 pessoas que fizeram avaliação e ainda não têm procedimento marcado.

## Rodar localmente

Precisa do Node 22.18 ou mais novo.

```bash
npm install
npm run dev
npm test
```

Os testes de tela abrem o app no Chrome ou no Edge e conferem números, teclado, acessibilidade e larguras de 320 a 1920 px:

```bash
npm run build
npm run test:telas
```

Os cálculos ficam em `src/lib`, separados da interface. Faturamento é a soma dos atendimentos realizados **e** pagos, no mês em que aconteceram. "Hoje" vem do arquivo de dados (11/12/2026), não do relógio.

Os gráficos usam o [Recharts](https://recharts.github.io), com o visual adaptado do [Tremor](https://tremor.so) (Apache 2.0). Os ícones são do Material Symbols (Apache 2.0).
