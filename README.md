# Clínica Aurora

Duas telas para a Dra. Helena, dona de uma clínica de estética fictícia:

- [Página inicial](https://clinica-aurora-ashy.vercel.app): como está o mês, em 1 minuto.
- [A receber](https://clinica-aurora-ashy.vercel.app/a-receber): quem cobrar e por onde começar.

Para ver como cheguei nelas:

- [Figma](https://www.figma.com/design/xA4Yp59TA3vVyeZRz3Kmo6/Cl%C3%ADnica-Aurora---Desafio-AJA?node-id=1-300): a estrutura que desenhei. Os valores por canal ali são de exemplo. Os números reais e o acabamento final estão no site.
- [Problem board](https://claude.ai/artifact/VebK1xcXB9a6fmZ8PCjtpv): os cinco problemas que comparei.
- [Análise pela persona](https://claude.ai/artifact/GN7HrUqFXjyZ2pq42sTGWH): as três versões de cada tela e as notas.
- [Documento de produto](https://claude.ai/artifact/LvNrKqdr3ut9trBxpCvDab): prioridades, critérios de aceite e o que mudou até a versão final.

## Por que esse problema

A clínica tem R$ 64,1 mil em 42 atendimentos já realizados e não pagos. É mais de seis vezes a queda de faturamento de outubro para novembro.

Comparei cinco problemas por impacto, confiança e facilidade de resolver. A queda do canal Indicação chamava mais atenção, mas ele já se recuperou em dezembro. O dinheiro em aberto continua lá, e a Helena pode agir hoje: 19 das 34 pacientes que devem têm consulta marcada e somam R$ 36,7 mil. Dá para resolver na recepção, sem ligação de cobrança.

Faltas e agenda ficaram fora porque os dados não mostram a causa. Na Página inicial, faltas e avaliações paradas aparecem só como alerta.

## O que decidi no caminho

- **Resposta antes do gráfico.** A Página inicial abre com uma frase que diz como está o mês. Dezembro é comparado com os mesmos dias de novembro, não com o mês inteiro.
- **Uma linha e uma mensagem por pessoa.** O pagamento é por atendimento, mas a conversa é com a paciente.
- **Cobrar sem constranger.** Avaliei as telas pelo momento da Helena, sexta à noite e cansada. Daí veio o “Cobrar pessoalmente”, para separar quem ela prefere abordar na clínica em vez de mandar mensagem.
- **O dinheiro entra no mês certo.** Receber hoje um atendimento de outubro aumenta outubro, não dezembro. Por isso existe o “Recuperado hoje”.
- **O que descartei.** Uma lista de tarefas na Página inicial, que viraria mais trabalho na sexta à noite, e um quadro por status em A receber, melhor para quem cobra todo dia. Cobrança automática e link de pagamento também ficaram fora do escopo.
- **Uma mudança de ideia.** Comecei sem bibliotecas além da stack pedida. Abri exceção só para os gráficos.

No fim, uma pessoa de fora fez o teste de 1 minuto com a Página inicial. Não entrevistei donas de clínica, então a persona ainda é uma hipótese.

## Como usei a IA

Usei o Claude na análise dos dados, nas opções de tela, no código e nos testes. Aprovei cada etapa antes da seguinte: problema, visual, estrutura e cada tela.

A IA recomendou A receber logo na primeira análise. Só aceitei depois de comparar com os outros quatro problemas. A estrutura final das telas é a que desenhei no Figma.

Ela também errou, e foi a conferência que mostrou:

- Contou 23 pessoas sem próximo passo onde eram 21.
- Depois de algumas ações, o painel trocava de paciente sozinho, com risco de cobrar a pessoa errada.
- Dicas que sumiam e uma barra de rolagem duplicada passaram nos testes dela. Eu achei usando a tela.

Por isso os cálculos têm testes e foram refeitos numa segunda conta, sem usar o código do app. Outro agente, que não participou da construção, revisou a primeira versão. A conferência também pegou um erro meu: no Figma, escrevi 24 pacientes onde eram 34.

## Limites

- Só as duas telas do desafio funcionam. Os outros itens do menu avisam que ainda serão construídos.
- Não há servidor nem login. O que a Helena registra fica só no navegador dela, e a recepção não vê em outro computador. Com dados reais de pacientes, seriam necessários login, servidor e cuidados da LGPD.
- Os dados não têm telefone, então o contato é escolhido no WhatsApp.
- Dá para receber um atendimento e deixar os outros do mesmo paciente em aberto. Mas cada atendimento é pago por inteiro, em uma ou mais formas: não dá para registrar R$ 1.000 de um que custou R$ 2.690.
- Testei no Chrome. Faltam Safari, Firefox e um leitor de tela de verdade.

O próximo passo seria cuidar das 21 pessoas que fizeram avaliação e ainda não têm procedimento marcado.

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
