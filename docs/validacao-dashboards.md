# Validação dos cinco dashboards CyPark

Verificação com Grafana 13.2.1, Prometheus, Loki e os CSVs provisionados. As capturas usam o intervalo de 02/12/2026 19:17:19 a 02/12/2026 20:17:19 (America/Sao_Paulo).
A prévia da branch usou uma instância temporária de Grafana em 127.0.0.1:3301 e as fontes de monitoramento do laboratório em execução.

## Revisão visual do guia CyPark

A revisão passou nos 40 testes da aplicação e nos 37 testes de evidência. O build, a configuração do Compose e os testes de regras do Prometheus também passaram. A janela de apresentação foi repetida para comparar diretamente os resultados.

| Conferência | Resultado da revisão |
|---|---|
| Consultas | 47 consultas CSV, 32 consultas PromQL e 3 consultas LogQL executadas. |
| Navegação | 113 referências verificadas e 10 navegações preservando o período e os filtros. |
| Captura | 85 PNGs gerados no ensaio completo, com cinco panoramas entregues para apresentação. |
| Janela sem coleta | Dados operacionais vazios e 47 consultas históricas com o conteúdo preservado. |
| CPU e memória | As duas ordenações coincidiram com a seleção independente de oito dos dez ativos. O filtro de API retornou API e host. |
| Eventos | 245 autenticações e 3.838 acessos, todos HTTP 200. A exportação paginada confirmou os totais do painel nessa janela. |

As [convenções visuais](estilo-dashboards.md#verificação-na-janela-de-apresentação) registram as cores, as regras de leitura e o contraste medido.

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
