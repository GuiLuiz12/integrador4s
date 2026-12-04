# Validação dos cinco dashboards CyPark

Verificação com Grafana 13.2.1, Prometheus, Loki e os CSVs provisionados. As capturas usam o intervalo de 02/12/2026 19:17:19 a 02/12/2026 20:17:19 (America/Sao_Paulo).
A prévia da branch usou uma instância temporária de Grafana em 127.0.0.1:3301 e as fontes de monitoramento do laboratório em execução.

## Entrega v4.1

Validada no Grafana 13.2.1 com tema Sapphire Dusk, zoom de 100%, em 1366 × 768 e 1920 × 1080, nos modos normal e kiosk. O período de apresentação foi 02/12/2026 das 19h17min19s às 20h17min19s em São Paulo. O verificador consultou 54 CSVs, 40 consultas PromQL e 3 LogQL. Registrou 158 referências, 10 navegações entre visões e 87 capturas. As consultas e o console do navegador passaram na verificação de erros.

| Indicador novo ou ampliado | Onde conferir | Fonte e interpretação |
|---|---|---|
| Aderência técnica por dimensão | Executiva 15 e Governança 606, matriz 401 | Agrupamento dos dez controles aplicáveis do checkpoint. Acesso 2/4, detecção 1/1, minimização e evidências 3/3, recuperação e observação 0/2. O total de 6/10 mede o recorte técnico interno. |
| Cobertura de tratamento e redução comprovada | Riscos 505 | Cinco riscos com tratamento e nenhuma queda de nota entre avaliações inerente e residual. |
| Saúde da observação | Segurança 118, resumo 120 e detalhe 110 | Estado de Prometheus, Loki e Alloy. A cobertura incompleta tem indicação própria. |
| Incidentes por categoria e tempos de resposta | Segurança 111 e 2 | Quatro IDs fechados nas análises. Os tempos usam a população de cada cenário. |
| Amostra de minimização e preservação | Governança 609 | 70/70 eventos com campos permitidos e 70/70 preservados após reinício, em 16/11/2026. A política de retenção configurada é de 168 h. |

No navegador, os oito painéis executivos abriram seus destinos. O clique no 60% chegou à matriz com CT-03 pendente, R-02, AC-02 e S3-VAL. O registro R-01 abriu INC-01, as referências E03/E05 e AC-01. As tabelas das cinco visões exibiram os dois tons alternados na ordem de origem. A cor acompanha o registro após ordenação. O menor contraste medido no texto visível foi 5.06:1.

O Grafana distinguiu a janela normal, o alerta histórico FalhaDeColeta em pending, a cobertura parcial e o período sem dados. Os resultados históricos mantiveram seu recorte fixo. A validação usou o histórico disponível e não provocou indisponibilidade. Build, configuração Compose, regras, 41 testes Node e 37 testes de evidência passaram.

## CyPark Navy v3

Os 41 testes da aplicação e os 37 testes de evidência passaram, assim como o build, a configuração Compose e os testes de regras. A seleção de Sapphire Dusk no perfil gravou `sapphiredusk`. As preferências da organização e do usuário retornaram esse mesmo valor após o reinício da instância de validação.

| Verificação | Resultado |
|---|---|
| Dados da v2 | 47 conjuntos de dados CSV confrontados linha a linha. As 31 consultas PromQL e as três LogQL que permaneceram em seus painéis mantêm as expressões anteriores. A consulta de coleta que acompanhava a timeline passou para o Stat 119 com janela explícita de 15 s. |
| Verificação no Grafana | 48 consultas CSV, 39 PromQL e 3 LogQL. 121 referências verificadas e 10 navegações preservaram período e filtros. O ensaio gerou 89 capturas. |
| Leitura em 1366 × 768 e 1920 × 1080 | Cards com 1 de 5, 3 de 5 e 4 de 5. Quatro marcos de incidente por linha e quatro incidentes em 425. Cinco riscos, dez controles, dez ações e três controles de retenção visíveis nas respectivas tabelas. |
| Janela normal | Em 02/12/2026 das 19h17min19s às 20h17min19s BRT, a coleta estava ativa e o resumo indicou “Nenhum alerta ativo observado”. O gráfico exibiu o eixo temporal vazio. |
| Alerta com cobertura parcial | Das 09h45 às 09h49 BRT do mesmo dia, o Prometheus retornou a regra FalhaDeColeta, severidade warning, estado pending. A timeline exibiu as faixas dos alvos e o resumo indicou “Alerta observado · cobertura incompleta”. |
| Avaliação de firing | As observações preservadas de ConsultaAssistencialIndisponivel (critical) e FalhaDeColeta (warning) corresponderam aos mapeamentos de rosa e laranja. A janela consultada na fonte ativa tinha apenas o estado pending. |
| Perda de cobertura | A janela que se estende além da coleta mostrou “Cobertura incompleta”. Um período completamente sem amostras mostrou “Sem dados” nos dois cartões. Nessa última janela, 48 consultas históricas conservaram o conteúdo. |

Para reproduzir a captura do SOC, acrescente `--alert-from 2026-12-02T12:45:00Z --alert-to 2026-12-02T12:49:00Z` ao comando do verificador enquanto a fonte conservar o intervalo. O pacote inclui as fotos do SOC para alerta observado, cobertura incompleta e ausência de dados. Os resultados de contraste das capturas principais estão nas [convenções visuais](estilo-dashboards.md#medições-históricas-da-v3-na-janela-de-apresentação).

## Revisão visual v2

A revisão passou nos 40 testes da aplicação e nos 37 testes de evidência. O build, a configuração do Compose e os testes de regras do Prometheus também passaram. A janela de apresentação foi repetida para comparar diretamente os resultados.

| Conferência | Resultado da revisão |
|---|---|
| Consultas | 47 consultas CSV, 32 consultas PromQL e 3 consultas LogQL executadas. |
| Navegação | 113 referências verificadas e 10 navegações preservando o período e os filtros. |
| Captura | 85 PNGs gerados no ensaio completo, com cinco panoramas entregues para apresentação. |
| Janela sem coleta | Dados operacionais vazios e 47 consultas históricas com o conteúdo preservado. |
| CPU e memória | As duas ordenações coincidiram com a seleção independente de oito dos dez ativos. O filtro de API retornou API e host. |
| Eventos | 245 autenticações e 3.838 acessos, todos HTTP 200. A exportação paginada confirmou os totais do painel nessa janela. |

As [convenções visuais](estilo-dashboards.md#medições-históricas-da-v3-na-janela-de-apresentação) registram as cores, as regras de leitura e o contraste medido.

## Entrega funcional inicial

| Verificação | Resultado |
|---|---|
| Geração e build | Cinco JSONs reproduzíveis, tabela de rastreabilidade gerada e compilação TypeScript concluída. |
| Aplicação | 39 testes aprovados em `npm test`. |
| Evidências | 37 testes aprovados em `npm run test:evidence`. |
| Configuração | `npm run config:check` aprovado e `npm run test:rules` aprovado pelo promtool. |
| Consultas no Grafana | 47 consultas CSV, 33 PromQL e 3 LogQL executadas. |
| Navegação | 110 referências internas verificadas. 10 navegações no navegador conservaram período e variáveis, nos modos normal e kiosk. |
| Janela sem coleta | Séries operacionais vazias e conteúdo de 47 consultas históricas idêntico ao da janela observada. |
| Inspeção visual | 84 capturas de visão, bloco, detalhe ou cenário, incluindo cinco panoramas completos. Sem erros de consulta ou JavaScript na verificação. |
| Preservação histórica | Os 289 arquivos versionados em `analysis/` e `evidence/` correspondem ao commit de base `dc055c4`. |

### Consultas por visão

| Visão | Blocos | CSV | PromQL | LogQL |
|---|---:|---:|---:|---:|
| CyPark · Executiva | 8 | 6 | 4 | 0 |
| CyPark · Infraestrutura e continuidade | 8 | 1 | 24 | 0 |
| CyPark · Segurança e incidentes | 8 | 5 | 5 | 3 |
| CyPark · Riscos e vulnerabilidades | 8 | 9 | 0 | 0 |
| CyPark · Governança e privacidade | 8 | 26 | 0 | 0 |

### Eventos por tipo e status

A exportação paginada consultou 15 janelas do Loki. Os totais do painel 117 coincidiram com a contagem de respostas distintas por `service + instance_id + correlation_id` no mesmo intervalo.

| Evento | Linhas do painel | Respostas distintas |
|---|---:|---:|
| authentication · HTTP 200 | 245 | 245 |
| record_access · HTTP 200 | 3838 | 3838 |

O Loki do laboratório limita as consultas a 500 séries. Para cobrir a hora completa, o gráfico agrupa linhas de resposta por evento e status. A conferência de unicidade usa os registros paginados. O filtro exclui diagnósticos `request_error` do gráfico e os mantém disponíveis no detalhe de logs.

### Reprodução

Com o laboratório ativo, o comando abaixo verifica as definições provisionadas, respeitando a retenção das fontes. Para uma instalação padrão, a porta local é 3001. A opção `--port 3301` foi usada na prévia.

```bash
npm run dashboard:verify -- --from 2026-12-02T22:17:19.000Z --to 2026-12-02T23:17:19.000Z
```

Os catálogos recolhidos preservam os 18 indicadores da Sprint 2 e os 12 da Sprint 3. Os testes de filtros exercitam serviço, evento, correlação, instância e um evento real com a chave composta. A especificação de cada bloco está na [tabela de rastreabilidade](rastreabilidade-dashboards.md).

## Arquivos da mudança

- `scripts/dashboard-model.mjs` e `scripts/dashboard.mjs` definem os blocos, a navegação e a geração da rastreabilidade.
- `dashboards/{saude,infraestrutura,secops,riscos,governanca}.json` contêm as cinco definições provisionadas.
- `scripts/verify-dashboard.mjs` e `tests/dashboard.test.ts` verificam as cinco visões.
- `infra/compose.yaml` define o idioma padrão do Grafana. `scripts/help.mjs` e `scripts/lab.sh` apresentam os comandos e endereços atualizados.
- `README.md`, `docs/arquitetura.md`, `docs/indicadores.md`, `docs/rastreabilidade-dashboards.md` e este registro documentam o uso, as fontes e a validação.
