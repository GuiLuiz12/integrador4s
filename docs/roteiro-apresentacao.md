# CyPark · Roteiro da suíte e da apresentação

A banca vai ver um profissional abrir um prontuário fictício, perder acesso durante a manutenção do PostgreSQL e voltar a consultar o mesmo prontuário. A clínica e o simulador usam a mesma API e o mesmo banco. O Grafana mostra o que aconteceu nesta rodada e também permite abrir as análises das sprints anteriores.

**Para a banca, com o laboratório já preparado:** confira `npm run health`, prepare as duas janelas pelo menu **Apresentação** da clínica e siga a tabela da seção 3. Os comandos da suíte ficam na seção 2 para quem precisar reproduzir o aceite.

## 1. Abrir o laboratório certo

Use a branch `feat/atendimento-integrado` do [PR #1](https://github.com/GuiLuiz12/integrador4s/pull/1). O ZIP do Drive reúne as evidências da entrega. Para instalar em outra máquina, obtenha o código completo da branch.

**No host já preparado**, abra dois terminais na raiz do mesmo checkout. Confira a branch e o estado da aplicação no terminal A.

```bash
git branch --show-current
npm run status
npm run health
```

Se o laboratório estiver parado, execute `npm start` e espere a mensagem de prontidão. Quando já estiver ativo e a API responder `alive` e `ready`, prossiga diretamente. As portas publicadas no host são 3000 (clínica) e 3001 (Grafana).

**Em uma nova instalação Ubuntu**, execute uma vez:

```bash
git clone --branch feat/atendimento-integrado https://github.com/GuiLuiz12/integrador4s.git
cd integrador4s
./bootstrap.sh
npm run setup
npm start
```

O projeto usa volumes do Docker para PostgreSQL, Prometheus e Loki. Em um host existente, use o `.env` correspondente a esses volumes. As séries locais estão sujeitas à retenção configurada. Em um host novo, a stack inicia seu próprio histórico operacional. As evidências e análises versionadas acompanham o checkout.

## 2. Rodar a suíte de validação antes da apresentação

Para a primeira execução das ferramentas de teste nesse checkout, prepare as dependências locais. O verificador visual usa Chromium.

```bash
npm ci
npm run browser:setup
```

Para repetir a validação técnica antes da banca, com a stack pronta, execute este bloco no terminal A. Se o tempo for curto e o laboratório estiver pronto, vá direto à seção 3 para apresentar.

```bash
npm run build && npm test && npm run test:evidence && \
  npm run config:check && npm run test:rules && \
  npm run test:integration && npm run dashboard:verify
```

O bloco executa, em sequência, build TypeScript, testes Node, testes Python de evidências, validação do Compose, regras do Prometheus, integração com PostgreSQL e regressão visual dos cinco dashboards. Ele para na primeira falha. Ao terminar com sucesso, o terminal mostra `CyPark validado: cinco visões` e o caminho das capturas e do `validation.json` em `evidence/runs/cypark-…/`. O Grafana usa a última hora para essa verificação. Reserve alguns minutos. A etapa de integração confere login, consulta, permissões de leitura, nove alvos e portas publicadas.

O aceite completo da entrega inclui também a interrupção de 45 segundos. Para comprová-la com capturas e tempos, faça a seção 4 em seguida. Para mostrar o funcionamento à banca, siga a seção 3.

## 3. Apresentar ao vivo com quatro cliques

**Antes de começar a fala.** No host da stack, autentique-se no [Grafana](http://localhost:3001/) como `admin` com a senha `GRAFANA_PASSWORD` do `.env`. Abra a [clínica](http://localhost:3000/) pela URL inicial para gerar uma nova rodada. No menu **Apresentação**, abra **Segunda janela de login** e **Abrir Grafana**. Os dois links carregam o mesmo identificador de rodada. Deixe as janelas lado a lado ou prontas para alternar.

O comando `npm run access` indica a localização do arquivo de credenciais. Consulte as senhas antes de compartilhar a tela. Preencha os dois formulários com `profissional2` e a senha `PROF_2_PASSWORD` do mesmo `.env`. Deixe o terminal B na raiz do checkout, pronto para a manutenção. Comece a fala com os dois formulários preenchidos, antes do primeiro clique.

| Momento | O que fazer ou dizer | O que a banca vê |
| --- | --- | --- |
| 1 · Clínica, janela A | Clique em **Entrar**. “Vou acessar a clínica como profissional.” | A listagem abre. O login retorna 200. |
| 2 · Clínica, janela A | Clique em **Abrir prontuário**. “Este registro fictício vem do PostgreSQL.” | A tela exibe o prontuário 01. A consulta retorna 200. |
| Manutenção · terminal B | Execute `npm run simulate:db-outage -- 45`. Espere a indicação `Stopped` do PostgreSQL e deixe o comando em execução. | O banco que atende a clínica e o simulador fica temporariamente indisponível. |
| 3 · Clínica, janela A | Durante a parada, clique em **Atualizar prontuário**. | O conteúdo anterior sai da tela. A clínica informa indisponibilidade, HTTP 503. |
| 4 · Clínica, janela B | Ainda durante a parada, clique em **Entrar** com a mesma conta. | O login também retorna 503. |
| Grafana da rodada | Mostre **Investigação · eventos da API**. Aguarde a atualização de 5 s e a ingestão dos logs. | Em ordem cronológica, login 200, consulta 200, consulta 503, login 503. Leia pelos horários, pois as linhas mais recentes aparecem primeiro. |

Os quatro cliques e a exibição no Grafana compõem a demonstração de até dois minutos. A recuperação pode ser mostrada depois. Quando o comando de manutenção terminar, confirme `npm run health` com `ready`. Na janela B, clique em **Entrar** e **Abrir prontuário**. Dois novos eventos 200 aparecem no mesmo painel. Se o banco precisar de retomada manual, execute `npm run db:restore`, depois `npm run db:check` e `npm run check`.

## 4. Repetir o ensaio com verificação automática

Esse é o modo usado para produzir os prints e cronometrar a fala. O Chromium roda em segundo plano. Para a banca acompanhar as telas no projetor, use o modo manual da seção 3.

Além do Chromium da seção 2, o verificador usa Python 3, a voz pt-BR do eSpeak NG e acesso ao Docker pelo usuário do terminal (`docker info`). No Ubuntu, os pacotes de voz são `libespeak-ng1` e `espeak-ng-data`. Se faltarem, instale-os com `sudo apt install libespeak-ng1 espeak-ng-data`.

1. No **terminal A**, execute `npm run atendimento:verificar`. Ele abre uma nova rodada e faz os dois primeiros cliques.
2. Aguarde a mensagem **PRONTO PARA MANUTENÇÃO** no terminal A. Só então execute no **terminal B**:

   ```bash
   npm run simulate:db-outage -- 45
   ```

3. Deixe ambos terminarem. O terminal A imprime `PASS`, a pasta do ensaio e a duração da apresentação. Em `evidence/runs/atendimento-…/`, abra `resultado.json`, `grafana-quatro-cliques.png` e `grafana-recuperacao.png`. O verificador compara o prontuário com uma consulta SQL independente, confirma os seis eventos no Grafana, a queda e a volta do probe e a retomada do simulador.

## 5. Mostrar os dados que já existiam

| Pergunta da banca | Onde mostrar | Como interpretar |
| --- | --- | --- |
| “Quais foram os meus cliques?” | **Apresentação → Abrir Grafana** na clínica | Eventos reais da API, coletados pelo Alloy e consultados no Loki. O filtro seleciona o UUID desta rodada. |
| “O incidente também afetou o simulador?” | [Infraestrutura e continuidade](http://localhost:3001/d/cypark-infra) e [Executiva](http://localhost:3001/d/saude-v01), no intervalo dos últimos 15 minutos | O gerador continua tentando consultar durante a parada. As séries operacionais incluem o tráfego humano e o automático. A coleta pode levar alguns ciclos para mostrar a recuperação. |
| “Como isso se relaciona com o trabalho anterior?” | [Segurança e incidentes](http://localhost:3001/d/cypark-secops), [Riscos](http://localhost:3001/d/cypark-riscos) e [Governança](http://localhost:3001/d/cypark-governanca) | A cronologia histórica e os registros de riscos, controles e ações conservam as evidências e datas de origem. Mudar o seletor de tempo altera as consultas operacionais. Uma nova rodada acrescenta telemetria e sua própria pasta de evidências. |

Um login bem-sucedido aparece no painel como `authentication · HTTP 200`. Uma senha recusada aparece como `authentication · HTTP 401` e alimenta o indicador **Falhas de login · 1 min**. O link de apresentação abre os últimos dez minutos com atualização de cinco segundos. Para localizar um login anterior, amplie o intervalo no Grafana.

As sessões longas de coleta e o teste de instalação em VM são experimentos independentes. A apresentação usa o gerador normal que já sobe com a stack. O [aceite de 4 de dezembro](https://github.com/GuiLuiz12/integrador4s/tree/b8c2d05317c8a3d6047f65c1070e097719bf32b7/evidence/atendimento-integrado/2026-12-04) traz as duas rodadas registradas e a validação separada das cinco visões.
