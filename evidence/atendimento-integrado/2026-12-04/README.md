# Aceite da clínica integrada · 4 de dezembro de 2026

A clínica na porta 3000 autenticou um profissional e exibiu o registro 1 da base fictícia `healthlab`. O verificador comparou o identificador, o paciente e o resumo recebidos da API com uma consulta SQL independente e conferiu o resumo na tela. O Grafana na porta 3001 mostrou cada resposta usando o mesmo UUID de rodada nas duas janelas. As capturas de tela preservam o conteúdo do prontuário fora da entrega.

| Ensaio narrado | Quatro eventos visíveis | Apresentação concluída | Indisponibilidade observada pela API |
| --- | ---: | ---: | ---: |
| [Rodada 2](rodada-2/resultado.json) | 34,56 s | 47,19 s | 46,21 s |
| [Rodada 3](rodada-3/resultado.json) | 29,99 s | 42,59 s | 46,25 s |

O cronômetro inicia com a primeira fala, após preparar as duas janelas e autenticar a sessão do Grafana. Ele termina ao concluir a narração com os quatro resultados visíveis. O operador solicitou 45 s de parada real do PostgreSQL em cada ensaio. A prontidão inclui o tempo de reinício. Depois da apresentação, os dois novos cliques de recuperação apareceram no mesmo painel.

| Verificação | Resultado observado |
| --- | --- |
| Fluxo clínico e logs da API | PASS nas duas rodadas. Login e consulta deram 200 antes da parada. A consulta da sessão aberta e o login da segunda janela deram 503. O prontuário desapareceu ao falhar a atualização. Após a retomada, login e consulta deram 200. |
| Simulador e probe | PASS. Na rodada 3 o contador do simulador registrou mais 44 tentativas com erro. Após a retomada, as consultas bem-sucedidas voltaram a crescer. Nas duas rodadas o probe registrou indisponibilidade e voltou a 1. |
| Clínica, APIs e dados | PASS. O teste de integração verificou 100 registros, três identidades, nove alvos e as duas portas locais. A API terminou com liveness e readiness saudáveis. [Resultado](integracao.json) |
| Grafana v4.1 | PASS. O navegador abriu as cinco visões, percorreu dez rotas de navegação e verificou 158 links. Foram 86 capturas, com filtros, período sem dados e resoluções de 1366 e 1920 px. As consultas e o JavaScript terminaram sem erro. [Resultado](grafana.json) |
| Regressão | PASS. Build TypeScript, 43 testes Node, 37 testes Python, regras do Prometheus e validação do Compose. As fontes de análise histórica e quatro dos cinco JSONs de dashboards estão idênticos aos da v4.1. O painel de eventos de Segurança ganhou o filtro da rodada. |

Na rodada preliminar o navegador confirmou os seis eventos. O comando de manutenção em execução encontrou um erro de leitura do shell durante uma edição do arquivo. O mecanismo de saída reiniciou o banco. As rodadas 2 e 3 repetiram o ensaio completo com o script estável e encerraram normalmente. Os registros da parada e do reinício acompanham cada rodada.

Para reproduzir o aceite, siga o [roteiro no README](../../../README.md#ensaio-com-manutenção-do-postgresql). O relatório do Grafana usa uma janela histórica para regressão das cinco visões. As capturas numeradas por rodada registram a telemetria ao vivo do ensaio.
