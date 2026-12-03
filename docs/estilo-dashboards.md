# Estilo dos dashboards CyPark Navy

Os cinco dashboards usam o tema nativo Sapphire Dusk do Grafana 13.2.1. O seletor de preferências gravou o identificador `sapphiredusk`, confirmado para a organização e o administrador após reiniciar o Grafana. A fonte é a sans-serif distribuída com o Grafana. A inspeção usou zoom de 100%.

| Uso | Paleta de referência | Aplicação |
|---|---|---|
| Superfícies | Fundo `#0B1220`, card `#111A2E`, superfície `#16213A`, borda `#233454` | O tema nativo determina as superfícies globais e os cabeçalhos. As tabelas de registros alternam as duas superfícies de célula pela opção nativa de estilo. |
| Texto | Principal `#EAF1FF`, secundário `#A9B7D6`, auxiliar `#7F91B2` | Valores neutros, rótulos e informações auxiliares. O texto nos indicadores de estado acompanha a cor. |
| Séries | Ciano `#26D0FF`, azul `#5B8CFF`, violeta `#A59AFF` | Vazão em ciano. CPU, progresso e checkpoint final em azul. Memória, comparação histórica e checkpoint inicial em violeta. |
| Estado | Verde `#5EDC8A`, amarelo `#F5C451`, laranja `#FF9F5A`, rosa `#FF6B7A` | Saúde ou conclusão, atenção ou pendência, risco alto ou aviso disparado, criticidade ou violação. |

Os tokens estão no [módulo de paleta](../scripts/dashboard-palette.mjs). Para exportar a identidade completa, o gerador e a configuração das preferências acompanham os cinco JSONs na branch.

## Leitura das visões na v3

- **Executiva e riscos.** O valor numérico precede o total de riscos do registro. No checkpoint de 16/11/2026 há um risco crítico e três altos entre cinco avaliados. Os quatro prioritários representam 80%. O rosa na exposição sinaliza o risco crítico associado. O apetite formal está pendente. As barras históricas de 503 representam respostas por operação em 26/10/2026.
- **Infraestrutura.** A disponibilidade exibe a cobertura do período. O orçamento usa a meta de 99% e mostra amostras e cobertura. Vazão e erros têm painéis próprios em respostas por segundo. As linhas de login 503 e consulta 5xx partem de zero na escala automática. O detalhe mantém o percentual clínico de 5xx e a meta de menos de 1%. A p95 aparece em milissegundos com referência de 500 ms.
- **Capacidade.** Cada ranking mostra até oito ativos no instante final. CPU dos contêineres usa a quota configurada e memória usa o limite individual. CPU do host considera todos os núcleos e memória considera o total físico. Acima de 80%, a barra recebe a cor de aviso. Os links dos rankings abrem as séries completas. Na comparação histórica, cada pico assume a cor de violação apenas quando alcança um limite estrito ou ultrapassa o limite aplicável à métrica.
- **SOC.** A timeline mostra a regra, o alvo, a severidade e o estado de cada alerta observado. O cartão de coleta usa a última amostra dos 15 segundos finais. O cartão do período verifica as amostras esperadas em intervalos de 15 segundos e a avaliação dos grupos de continuidade e segurança. A falta de cobertura e a presença de um alerta podem ocorrer juntas. Na ausência de amostras de alerta, um único valor nulo fornece o eixo temporal ao Grafana. O painel mantém as lacunas. A cronologia exibe os quatro registros em BRT e abre os timestamps originais, com fuso e frações de segundo.
- **Governança.** Na v3, os indicadores de execução usam arcos azuis. As metas oficiais estão nas descrições. Gaps críticos recebem destaque próprio. As tabelas preservam os dez controles, as dez ações e os três controles de minimização, retenção e preservação.
- **Tabelas.** Os cabeçalhos ficam visíveis, com células de altura média e quebra nas colunas descritivas. Tabelas largas permitem rolagem horizontal e inspeção de célula. A seção de sustentação técnica mantém os registros consultáveis por ID.

A implementação usa os componentes nativos. [Stat](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/stat/) · [State timeline](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/state-timeline/) · [Table](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/table/)

## Medições históricas da v3 na janela de apresentação

Os prints usam 02/12/2026, das 19h17min19s às 20h17min19s de São Paulo, o mesmo intervalo das versões anteriores. A inspeção no Chromium cobriu 1366 × 768 e 1920 × 1080. A tabela abaixo registra o contraste do texto visível nos cinco panoramas de 1920 px, incluindo texto desenhado em canvas. Os critérios usados foram 4,5 para texto comum e 3 para texto grande. [WCAG 2.2, contraste mínimo](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

| Elementos avaliados | Amostras | Menor razão de contraste |
|---|---:|---:|
| Títulos | 44 | 17,44:1 |
| Tabelas | 535 | 6,34:1 |
| Rótulos e valores | 124 | 5,25:1 |
| Texto em gráficos | 205 | 17,44:1 |

## Revisão v4.1

A Executiva e a Governança compartilham o cálculo de aderência técnica no checkpoint. O percentual considera cada controle aplicável uma vez. As quatro barras mostram as contagens de acesso, detecção, minimização e recuperação. O plano total e as ações P1 têm denominadores próprios.

Os fundos alternados usam o recurso nativo de estilo de célula do Grafana, com um campo de apresentação associado a cada registro estático. Ao ordenar, a cor acompanha o registro. As matrizes mantêm as cores de risco por célula. O tema controla o cabeçalho. As tabelas largas oferecem rolagem e inspeção de células.

Na Executiva, cada KPI abre o painel correspondente. A cronologia apresenta o impacto histórico do INC-01. A matriz de Governança relaciona os controles às ações, riscos, referências orientativas da LGPD e evidências. O p95 usa escala automática a partir de zero e mantém a meta de 500 ms na descrição. Os cenários e os tempos de resposta são históricos.
