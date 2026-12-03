# Estilo dos dashboards CyPark

Os cinco dashboards usam o tema escuro Aubergine e visualizações nativas do Grafana. Os nomes, unidades, IDs de evidência e rótulos de estado acompanham as cores. A paleta usada pelo gerador está em [dashboard-palette.mjs](../scripts/dashboard-palette.mjs).

| Função | Cores | Aplicação |
|---|---|---|
| Superfícies | Fundo `#1C1027`, linha `#241431`, alternância `#291739`, card de referência `#2B1839`, borda `#3A2148` | As tabelas executivas alternam as duas cores de linha. Os cabeçalhos herdam o fundo nativo Aubergine `#3C2136` no Grafana 13.2.1. |
| Texto | Principal `#F2EAF7`, secundário `#CDBFD8`, auxiliar `#8D79A0` | O texto principal identifica medidas e registros. As matrizes usam texto escuro sobre as células de cor intensa. |
| Séries | Ciano `#27D7E7`, azul `#4FA3FF`, violeta `#8B5CF6`, magenta de apoio `#FF5DA2` | Ciano identifica a vazão e o checkpoint atual. Violeta distingue o checkpoint inicial e a operação de consulta no gráfico executivo de 503. |
| Estado | Saudável `#66E28F`, atenção `#FFCF5A`, aviso `#FF8C42`, crítico `#FF6B8A`, risco baixo `#2B7FFF` | O nível de risco, o status do controle e o estado de alerta também têm rótulos. |

## Leitura das medidas

- **Controles e execução.** Os arcos usam três faixas visuais. Abaixo de 50% o arco fica rosa, de 50% até antes de 80% fica amarelo e, a partir de 80%, fica verde. A meta interna de implementação continua em 100%. Na exposição a riscos, as cores seguem a direção inversa de gravidade. As faixas da exposição servem à leitura do gráfico e o apetite de risco segue pendente de definição formal.
- **Jornada clínica.** A vazão está em respostas clínicas por segundo. A legenda informa a média e o último valor da série. O painel vizinho coloca login 503 e consulta 5xx no mesmo eixo, em respostas por segundo. O link de detalhe abre a taxa percentual de 5xx e sua meta de menos de 1%. A série de p95 está em milissegundos e a linha amarela tracejada marca 500 ms.
- **CPU e memória.** Cada ranking usa o instante final do intervalo, reúne os contêineres ativos selecionados e o host e mostra até oito valores em ordem decrescente. CPU usa a taxa de 5 min. A memória representa a utilização observada no instante. A barra azul passa a ciano em 25% e a violeta em 50% para facilitar a comparação. Acima de 80%, a cor de atenção operacional passa a rosa.
- **Baseline e experimento.** Cada pico usa a unidade e o limiar do próprio registro. Em limites superiores, os últimos 10% até o limiar aparecem em amarelo. Ultrapassagens aparecem em rosa, incluindo igualdade para a meta estrita de erros. Na disponibilidade, ficar abaixo da meta produz rosa e os primeiros 10% da margem entre a meta e 100% aparecem em amarelo. Os demais valores usam a cor de texto principal.
- **Segurança.** O indicador de falhas de login apresenta o incremento observado. Zero fica verde, falhas positivas ficam amarelas e o alerta em `firing` determina o rosa. A timeline separa pendência, aviso disparado e crítico disparado. As barras de eventos HTTP 200, 401 e 503 usam ciano, amarelo e rosa.
- **Governança.** O badge de cada controle combina texto, contorno e fundo escuro. O checkpoint inicial é violeta e o atual é ciano. Os campos auxiliares de apresentação ficam ocultos nas tabelas.

O contraste dos textos é aferido nas cores renderizadas. O critério AA estabelece razão mínima de 4,5 para texto comum e de 3 para texto grande. [WCAG 2.2, critério 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Verificação na janela de apresentação

A leitura de 2 de dezembro de 2026, das 19h17min19s às 20h17min19s (São Paulo), usa os mesmos dados das capturas anteriores. Os rankings coincidiram com os oito maiores valores entre dez ativos observados. Com o filtro de API, cada ranking mostrou API e host.

No Chromium, a inspeção dos cinco panoramas a 1.920 px considerou o texto visível e os rótulos desenhados no canvas. Os resultados correspondem aos estados exibidos nessa janela.

| Elementos avaliados | Amostras | Menor razão de contraste |
|---|---:|---:|
| Títulos de painéis | 42 | 9,79:1 |
| Células e cabeçalhos de tabela | 395 | 5,28:1 |
| Rótulos e valores | 119 | 5,28:1 |
| Texto desenhado em gráficos | 206 | 9,79:1 |
