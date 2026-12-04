# Arquitetura e topologia

Nove serviços Docker em um único host Linux sustentam a consulta autenticada de prontuários fictícios. A API usa apenas SELECT; o perfil clínico lê todos os registros fictícios e não representa autorização por vínculo de um sistema de produção.

Os diagramas descrevem a configuração da Sprint 3. A topologia histórica da Sprint 1 permanece no [commit de 17/09/2026](https://github.com/GuiLuiz12/integrador4s/tree/09544272edb04a30653c01a9350e2b4ae8fc2606). Inspeção de configuração não comprova execução; essa comprovação vem das exportações e validações de cada período. As fontes atuais são o [Compose](../infra/compose.yaml), a [configuração do Prometheus](../monitoring/prometheus.yml), as [regras](../monitoring/rules.yml) e os módulos de [API](../apps/api/app.ts) e [gerador/probe](../apps/lab/server.ts).

Instalação, operação e testes estão no [manual principal](../README.md). O relatório da Sprint 2 é um documento estático; a API não serve seus dados ou fontes.

## Atendimento clínico integrado

Na porta 3000, o Fastify serve as três telas da clínica e atende as chamadas de login e consulta do navegador e do simulador. O conteúdo exibido vem do PostgreSQL existente. O token permanece na memória da janela. O navegador envia um UUID de rodada, e a API acrescenta um UUID próprio a cada requisição. No Grafana da porta 3001, o painel **Investigação · eventos da API** usa essa correlação para selecionar os eventos de resposta que o Alloy encaminhou ao Loki. O Prometheus coleta os contadores da API e a disponibilidade observada pelo probe. Os registros históricos dos dashboards mantêm seus períodos originais.

O operador interrompe o PostgreSQL pelo terminal do laboratório. A parada atinge os dois clientes. O [roteiro de ensaio](../README.md#ensaio-com-manutenção-do-postgresql) explica como observar a falha e confirmar a retomada.

## Componentes e chamadas

```mermaid
flowchart TB
    U["Operador local<br/>Navegador / cliente HTTP"]

    subgraph HOST["Host Linux — Docker Compose: governanca-saude"]
        G["Grafana :3000<br/>CyPark: executiva e operação/SecOps"]
        P["Prometheus :9090<br/>Coleta e avaliação de regras"]
        L["Lab :9091<br/>Gerador de carga + verificador"]
        A["API :3000<br/>Fastify / Node.js / JWT"]
        D[("PostgreSQL :5432<br/>healthlab")]
        N["Node Exporter :9100<br/>Métricas do host"]
        C["cAdvisor :8080<br/>Métricas dos contêineres"]
        AL["Alloy :12345<br/>Coleta e minimização de eventos"]
        LK[("Loki :3100<br/>Eventos centralizados")]

        L -->|"Login + consulta autenticada"| A
        A -->|"SQL / clinical_reader / SELECT"| D
        G -->|"Consultas PromQL"| P
        G -->|"Consultas LogQL"| LK
        AL -.->|"Docker logs: somente eventos da API"| A
        AL -->|"JSON permitido"| LK
        P -.->|"/metrics"| AL
        P -.->|"/metrics"| LK
        P -.->|"/metrics"| A
        P -.->|"/metrics e /probe"| L
        P -.->|"/metrics"| N
        P -.->|"/metrics"| C
        P -.->|"/metrics"| G
        P -.->|"/metrics — autocoleta"| P
    end

    U -->|"HTTP 127.0.0.1:3001"| G
    U -->|"HTTP 127.0.0.1:3000"| A

    classDef application fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef monitoring fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef database fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef user fill:#f1f5f9,stroke:#64748b,color:#0f172a
    class A,L application
    class G,P,N,C,AL,LK monitoring
    class D database
    class U user
```

As setas indicam quem inicia a chamada. Linhas contínuas representam consultas da aplicação ou do dashboard; linhas pontilhadas representam coleta iniciada pelo Prometheus, a cada 15 segundos. As respostas percorrem o caminho inverso.

O serviço `lab` reúne dois papéis no mesmo contêiner: o gerador acessa a API como `profissional1`; o verificador faz login como `monitor` e consulta o prontuário 1 quando o Prometheus chama `/probe`. O gerador inicia com uma consulta por segundo. A API autentica com JWT e consulta o banco usando `clinical_reader`, com acesso somente de leitura às tabelas `professionals` e `prontuarios`.

## Redes e portas

```mermaid
flowchart LR
    U["Operador local"]

    subgraph HOST["Host Linux — redes do Docker Compose"]
        ACCESS{{"access<br/>bridge"}}
        BACKEND{{"backend<br/>internal: true"}}
        MONITORING{{"monitoring<br/>internal: true"}}

        API["api :3000"]
        GRAFANA["grafana :3000"]
        DB[("postgres :5432")]
        LAB["lab :9091"]
        PROM["prometheus :9090"]
        NODE["node-exporter :9100"]
        CAD["cadvisor :8080"]
        ALLOY["alloy :12345"]
        LOKI["loki :3100"]

        ACCESS --- API
        ACCESS --- GRAFANA
        BACKEND --- API
        BACKEND --- DB
        MONITORING --- API
        MONITORING --- GRAFANA
        MONITORING --- LAB
        MONITORING --- PROM
        MONITORING --- NODE
        MONITORING --- CAD
        MONITORING --- ALLOY
        MONITORING --- LOKI
    end

    U -->|"127.0.0.1:3000 → :3000"| API
    U -->|"127.0.0.1:3001 → :3000"| GRAFANA

    classDef network fill:#f1f5f9,stroke:#64748b,color:#0f172a
    classDef application fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef monitoring fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef database fill:#fef3c7,stroke:#d97706,color:#78350f
    class ACCESS,BACKEND,MONITORING network
    class API,LAB application
    class GRAFANA,PROM,NODE,CAD,ALLOY,LOKI monitoring
    class DB database
```

Neste diagrama, linhas sem seta significam participação na rede, não chamadas ou regras de firewall.

| Rede | Serviços conectados | Configuração |
|---|---|---|
| `access` | API, Grafana | Bridge; permite a publicação local das portas e conexões de saída desses dois serviços |
| `backend` | API, PostgreSQL | `internal: true`; banco sem porta publicada |
| `monitoring` | API, Lab, Prometheus, Grafana, Node Exporter, cAdvisor, Loki, Alloy | `internal: true`; comunicação de monitoramento e tráfego Lab → API |

| Acesso no host | Destino no contêiner | Finalidade |
|---|---|---|
| `127.0.0.1:3000` | `api:3000` | API, OpenAPI, saúde e procedimento de recuperação |
| `127.0.0.1:3001` | `grafana:3000` | Cinco visões com entrada em `/d/saude-v01` |

As demais portas aparecem apenas nas redes do Compose. O repositório não define IPs fixos ou sub-redes com CIDR próprio; os serviços usam nomes DNS do Docker. Os contêineres de API e Grafana participam de múltiplas redes, conforme a tabela.

## Observabilidade e persistência

Há nove alvos de coleta: `api`, `probe`, `lab`, `node`, `cadvisor`, `prometheus`, `grafana`, `loki` e `alloy`. Os jobs `probe` e `lab` usam o mesmo serviço, em endpoints diferentes. PostgreSQL não tem exporter próprio: o laboratório observa seu impacto pelo fluxo autenticado, pela prontidão da API e pelos recursos coletados pelo cAdvisor.

Node Exporter lê os recursos do host, incluindo outros processos e projetos. cAdvisor lê metadados e os sockets Docker e containerd; as métricas de contêineres retidas pelo Prometheus são filtradas para o projeto `governanca-saude`. Os limites configurados somam 6,5 CPUs e 7,75 GiB. Os sockets montados como somente leitura ainda permitem chamadas às APIs dos daemons; cAdvisor e Alloy são componentes de confiança sem porta pública. Alloy acessa o socket Docker para descobrir e ler os eventos; a montagem `:ro` não impede chamadas mutáveis à API do daemon.

| Serviço | Volume persistente | Conteúdo |
|---|---|---|
| PostgreSQL | `postgres_data` | Dados fictícios e identidades |
| Prometheus | `prometheus_data` | Séries temporais; retenção de até 7 dias, também limitada a 2 GB |
| Grafana | `grafana_data` | Estado persistente do Grafana |
| Loki | `loki_data` | Eventos, índice TSDB, WAL e estado de retenção |
| Alloy | `alloy_data` | Posições persistentes da coleta |

O Prometheus avalia `ConsultaAssistencialIndisponivel`, `FalhaDeColeta` e `FalhasDeLoginRepetidas`; o Grafana mostra métricas, eventos e alertas. Não há Alertmanager ou serviço de notificações definido no Compose. Os logs locais do Docker mantêm rotação de 3 × 10 MB por serviço. Alloy seleciona somente `authentication`, `record_access` e `request_error` da API deste projeto e reconstrói o JSON com a lista de campos permitidos; correlação e instância permanecem no corpo, sem multiplicar os labels indexados.

Loki opera como instância monolítica com TSDB/filesystem, índice de 24 horas e Compactor habilitado para retenção de sete dias. Essa configuração e a persistência após reinício são verificáveis; não demonstram sete dias de coleta sem perdas. A exclusão por retenção é assíncrona e não substitui gestão de espaço livre. Os arquivos exportados preservam o recorte necessário à entrega mesmo após a expiração dos dados ao vivo. A [diretriz interna](diretriz-monitoramento.md) define acesso, finalidade, minimização e resposta.

A entrega é local, sem frontend clínico separado, serviços gerenciados ou alta disponibilidade. A implantação em VM e o acesso por túnel SSH são descritos como evolução futura, não como recursos provisionados.

## Comportamento do fluxo observado

Gerador e probe compartilham o serviço `lab`, mas usam identidades diferentes. O gerador reutiliza token por até 14 minutos; o probe autentica a cada coleta e valida o prontuário 1. Uma falha funcional produz `probe_success=0` com HTTP 200 no endpoint de métricas; uma falha de coleta produz `up=0` ou alvo ausente. A interrupção isolada de `/probe` preserva o gerador e `/metrics`.

Se a retenção de 2 GB do Prometheus for atingida, dados antigos podem ser removidos antes de sete dias. As [exportações](evidencias.md) preservam os valores efetivamente coletados e suas lacunas.

O cAdvisor acessa os sockets locais Docker e containerd. Instalações novas do [Docker 29 usam o armazenamento containerd](https://docs.docker.com/engine/storage/containerd/); nessa configuração, o [cAdvisor 0.60.5 consulta a API containerd](https://github.com/google/cadvisor/blob/v0.60.5/container/docker/factory.go) para identificar os contêineres Docker. A inicialização só declara prontidão após confirmar consulta funcional, cobertura de 100% e métricas dos nove serviços.

## Implantação futura em VM

Não há provisionamento de nuvem nesta entrega. A evolução prevista usa VM Linux isolada, Docker convencional, capacidade suficiente para o laboratório e acesso administrativo por SSH restrito à origem autorizada. O acesso ao Docker concede controle elevado do host e deve ser limitado aos operadores.

Os requisitos e a sequência de instalação e validação são os mesmos do [manual principal](../README.md#começar). Não transportar credenciais por repositório, relatório ou chat. Banco e coletores permanecem sem portas públicas.

O túnel `ssh -L 3001:127.0.0.1:3001 -L 3000:127.0.0.1:3000 usuario@vm` permite abrir o Grafana e a API localmente; o procedimento `/runbook` utiliza a porta 3000. Acesso público exigiria outra decisão de publicação, TLS e autenticação. Um único host e um único Prometheus não oferecem alta disponibilidade nem observação externa da perda total do laboratório.

## Análise e governança

O Grafana provisiona cinco definições em `dashboards/`. A página inicial executiva mantém o UID `saude-v01`. As visões de infraestrutura, segurança, riscos e governança usam `cypark-infra`, `cypark-secops`, `cypark-riscos` e `cypark-governanca`. Links preservam período e contexto, inclusive em kiosk. O diretório `dashboards/` é montado como somente leitura, e o provider consulta as definições a cada 30 s (`updateIntervalSeconds`), sem depender de notificações de arquivos do bind mount. Regenerar os JSONs dispensa recriar o Grafana; mudanças no Compose/provider ainda exigem recarregar o serviço, conforme o manual.

Prometheus alimenta a operação; Loki fornece eventos da API; a fonte TestData renderiza tabelas determinísticas dos registros analíticos. O seletor de tempo controla somente a operação e os logs. Checkpoints e ensaios mantêm datas e amostras explícitas. O filtro de serviço atua na infraestrutura; evento e correlação atuam nos logs, preservando a identificação da instância. Correlação aceita um ID literal ou `.*` para todos, sem interpretar regex arbitrária. As análises e fontes históricas são reutilizadas sem reescrita.

O tema nativo Sapphire Dusk é persistido pelas preferências do Grafana durante a inicialização. Ciano/lavanda distinguem séries sem estado; verde, amarelo e vermelho comunicam estados junto dos rótulos, e cinza identifica ausência de dados. A personalização usa componentes nativos e mantém a sanitização HTML. Essa apresentação não acrescenta serviço, porta, frontend ou API de relatório.

Esses registros não são um sistema de chamados nem um renderizador de documentos. O cálculo offline produz dados e as duas definições de dashboard; PDF e apresentação são montados a partir do pacote estático. A [entrega](entrega-sprint3.md) identifica os artefatos necessários e as etapas acadêmicas externas.
