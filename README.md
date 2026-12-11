# Manoa — Marketplace da Economia Criativa e do Artesanato de Pernambuco

O Manoa conecta artesãos pernambucanos a compradores de todo o Brasil. A aplicação oferece catálogo de produtos, perfis de artesãos e áreas para compradores, artesãos e administradores. O pagamento é simulado; não há integração com um gateway financeiro.

## Integrantes

<table width="100%">
  <tr>
    <td align="center" width="33%">
      <a href="https://github.com/emanoelhenrick">
        <img src="https://github.com/emanoelhenrick.png" width="90px" style="border-radius:50%;" alt="Emanoel Henrick"/><br />
        <b>Emanoel Henrick</b>
      </a>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/jenniferzeferino">
        <img src="https://github.com/jenniferzeferino.png" width="90px" style="border-radius:50%;" alt="Jennifer Zeferino"/><br />
        <b>Jennifer Zeferino</b>
      </a>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/RaieleLeite">
        <img src="https://github.com/RaieleLeite.png" width="90px" style="border-radius:50%;" alt="Raiele Leite"/><br />
        <b>Raiele Leite</b>
      </a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://github.com/RayssaRR">
        <img src="https://github.com/RayssaRR.png" width="90px" style="border-radius:50%;" alt="Rayssa Santana"/><br />
        <b>Rayssa Santana</b>
      </a>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/FelipeLV12">
        <img src="https://github.com/FelipeLV12.png" width="90px" style="border-radius:50%;" alt="Felipe Lopes"/><br />
        <b>Felipe Lopes</b>
      </a>
    </td>
    <td align="center" width="33%">
      <a href="https://github.com/injuje">
        <img src="https://github.com/injuje.png" width="90px" style="border-radius:50%;" alt="José Leandro"/><br />
        <b>José Leandro</b>
      </a>
    </td>
  </tr>
</table>

## Aplicação em produção

| Aplicação | URL |
| --- | --- |
| Frontend | https://manoamarket.vercel.app |
| API backend | https://marketplace-integrador-backend.vercel.app |
| Documentação da API (Swagger) | https://marketplace-integrador-backend.vercel.app/docs |
| Serviço de recomendação | https://manoa-recommendation-service.onrender.com (verificação de saúde em `/health`) |

O frontend e a API backend são implantados como aplicações separadas na Vercel. O banco de dados PostgreSQL é hospedado no Supabase e o serviço de recomendação roda no Render.

```mermaid
flowchart LR
    U[Comprador, artesão ou administrador]
    FE[Frontend Next.js<br/>Vercel]
    API[API REST Express<br/>Vercel]
    DB[(PostgreSQL<br/>Supabase)]
    REC[recommendation-service<br/>Render]

    U -->|HTTPS| FE
    FE -->|HTTP/JSON + JWT Bearer| API
    API -->|Prisma| DB
    API -->|HTTP POST /recommendations| REC
```

O backend e o banco conversam diretamente. O fechamento de compra é síncrono e usa uma transação do PostgreSQL para validar o estoque, atualizar a quantidade e persistir pedido e itens.


## Funcionalidades

- **Comprador:** navegação e busca no catálogo, filtros, perfil de artesãos, carrinho persistido, checkout simulado, histórico de pedidos e avaliações.
- **Artesão:** perfil e catálogo próprios, cadastro e edição de produtos, controle de estoque e acompanhamento de pedidos.
- **Administrador:** gestão de usuários e painel com indicadores.
- **Notificações (assíncronas):** comprador e artesão recebem avisos de pedido criado e de mudança de status no sino da barra de navegação.
- **Recomendações:** a página de produto exibe "Sugestões baseadas nas características dos produtos", obtidas em `GET /recommendations`. O backend envia o catálogo ativo ao `recommendation-service`, que ordena as peças por TF-IDF e similaridade de cosseno. Se o serviço não responder, o frontend usa um fallback local (peças com estoque e melhores avaliações).

## Stack e arquitetura

| Camada | Tecnologias | Responsabilidade |
| --- | --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, Zustand, Axios | Interface web e consumo da API |
| Backend | Node.js, TypeScript, Express | Rotas REST, autenticação JWT, regras de negócio e validação |
| Persistência | Prisma ORM, PostgreSQL no Supabase | Usuários, produtos, carrinhos, pedidos e avaliações |
| Recomendação | Node.js, Worker Threads, TF-IDF (Render) | Cálculo das sugestões de produtos consumidas pela API |
| Cache | Redis (ioredis) ou memória | Cache de leitura da vitrine, do detalhe do produto e dos indicadores do admin |
| Assíncrono | Fila `jobs` no PostgreSQL (padrão Outbox) | Notificações de pedido geradas fora do ciclo da requisição |
| Documentação da API | Swagger / OpenAPI | Referência interativa dos endpoints |

O backend usa camadas de **rotas → serviços → repositórios**, com entidades, DTOs e middlewares compartilhados. O Prisma executa as operações de persistência e as transações do checkout. A autenticação usa JWT enviado no header `Authorization: Bearer <token>`.

### Serviço de recomendação

O repositório contém `recommendation-service`, um servidor Node.js separado, publicado no Render, que calcula pontuações com TF-IDF e similaridade de cosseno usando Worker Threads. A comunicação com ele é uma chamada HTTP síncrona: a requisição aguarda o resultado enquanto o WorkerPool distribui partes do cálculo entre threads.

Fluxo da recomendação:

1. A página de produto do frontend chama `GET /recommendations?limit=N` na API.
2. O backend (`RecommendationService`) lê os produtos ativos no banco e faz `POST /recommendations` no serviço, com tempo limite de 15 segundos.
3. O serviço devolve `{ strategy: "content_based_tfidf", items: [...] }`, repassado ao frontend.
4. O frontend remove itens sem estoque ou já exibidos. Se a chamada falhar, usa um fallback local com as peças mais bem avaliadas.

A URL do serviço é configurada em `RECOMMENDATION_SERVICE_URL`; sem ela, o backend tenta `http://localhost:4000`.

## Cache

**Onde:** `GET /products` (vitrine, busca e filtros), `GET /products/{id}` (detalhe) e `GET /admin/dashboard` (indicadores).

**Por quê:** são as leituras mais frequentes da aplicação e mudam pouco. A vitrine é carregada em todas as visitas, e os indicadores do painel são agregações pesadas (somas, contagens e rankings sobre todos os pedidos).

**Como funciona:** padrão Cache-Aside em `backend/src/config/cache.ts`.
- Cada combinação de filtros gera uma chave própria (`products:list:{...}`).
- O TTL é de 60 s (`CACHE_TTL_SECONDS`).
- O cache é invalidado imediatamente após qualquer escrita que afete os dados: produto criado ou editado, mudança de estoque ou status, compra, avaliação, ativação de usuário ou mudança de status de pedido.
- Com `REDIS_URL` usa Redis; sem ela, memória do processo.
- Se o Redis cair, a API consulta o banco direto e continua respondendo.
- Toda resposta traz o header **`X-Cache: HIT | MISS | BYPASS`**, visível na aba Network.

Decisão registrada no [ADR-006](./docs/adr/adr-006-adotar-cache-de-leitura-da-vitrine-na-camada-de-repositorios-com-fallback-para-o-banco.md).

## Processamento assíncrono

**O que:** notificações de **pedido criado** (para o comprador e para cada artesão, só com as peças dele) e de **mudança de status** (para o comprador).

**Como funciona:**

```mermaid
sequenceDiagram
    participant C as Comprador
    participant API as API (checkout)
    participant DB as PostgreSQL
    participant W as Processador da fila
    C->>API: POST /purchases/finalize
    API->>DB: transação: pedido + baixa de estoque + job "order.created"
    API-->>C: 201 Created (sem esperar notificações)
    API->>W: dispara em segundo plano (waitUntil / worker)
    W->>DB: reserva job (FOR UPDATE SKIP LOCKED)
    W->>DB: transação: cria notificações + marca job "done"
    Note over W,DB: em caso de falha, retry com backoff (até 5 tentativas)
```

- A tarefa é gravada **na mesma transação** do pedido (padrão Outbox): compra desfeita não gera notificação, e compra confirmada sempre gera.
- Localmente, um worker em `server.ts` consulta a fila a cada 5 s. Na Vercel, o processamento roda logo após a resposta via `waitUntil`, e o admin pode forçá-lo com `POST /admin/jobs/process`.
- O frontend mostra as notificações no sino da navbar (`GET /notifications`, atualizado a cada 20 s).
- A situação da fila fica em `GET /admin/jobs` (contagem por status, tentativas e erros).

Decisão registrada no [ADR-007](./docs/adr/adr-007-processar-notificacoes-de-pedido-de-forma-assincrona-com-fila-outbox-no-postgresql.md).

## Testes

```bash
cd backend
npm test                      # testes unitários (cache e montagem das notificações)
npm run verify:cache-async    # verificação de ponta a ponta contra a API local
npm run verify:cache-async -- https://marketplace-integrador-backend.vercel.app   # contra produção
```

`verify:cache-async` usa os usuários da seed e **cria um pedido real de 1 unidade**. Ele confere:
- `HIT` na segunda leitura da vitrine, do detalhe e do dashboard;
- `MISS` e estoque atualizado depois da compra;
- a notificação do pedido entregue ao comprador;
- a tarefa da fila em `done`.

## Executar localmente

### Requisitos

- Node.js 20 ou superior e npm.
- Docker, para iniciar um PostgreSQL local, ou uma instância PostgreSQL acessível.

### 1. Iniciar o banco

Na raiz do repositório:

```bash
docker compose up -d postgres redis
```

O Compose disponibiliza PostgreSQL em `localhost:5432`, com o banco `marketplace_integrador`, e Redis em `localhost:6379`. O Redis é opcional: sem ele, o cache funciona em memória. Para usar outro banco, configure as URLs correspondentes no backend.

### 2. Configurar e iniciar o backend

Em `backend/.env`, configure:

```env
PORT=3000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/marketplace_integrador?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/marketplace_integrador?schema=public"
JWT_SECRET="substitua-por-um-segredo-longo-e-aleatorio"
RECOMMENDATION_SERVICE_URL="http://localhost:4000"
REDIS_URL="redis://localhost:6379"
```

`JWT_SECRET` é obrigatório. `DATABASE_URL` é a conexão usada pelo Prisma; `DIRECT_URL` é a conexão direta configurada no schema para operações de migração. Em produção, use os valores de conexão do Supabase, sem reutilizar as credenciais locais.

Em um terminal:

```bash
cd backend
npm ci
npm run prisma:migrate
npm run db:seed
npm run dev
```

A API fica em `http://localhost:3000`. O endpoint raiz `GET /` retorna o estado do servidor; a documentação Swagger fica em `/docs`.

### 3. Configurar e iniciar o frontend

Crie `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

Em outro terminal:

```bash
cd frontend
npm ci
npm run dev
```

A aplicação fica em `http://localhost:3001`. `NEXT_PUBLIC_API_URL` deve ser a URL base da API, sem acrescentar `/api`: as rotas do Express são expostas diretamente, por exemplo, `/products` e `/auth/login`.

### 4. Iniciar o serviço de recomendação

Para que as recomendações funcionem localmente, inicie o serviço em outro terminal:

```bash
cd recommendation-service
npm start
```

Ele inicia na porta `4000` por padrão, com verificação de saúde em `/health`. Se usar outra URL, configure `RECOMMENDATION_SERVICE_URL` no ambiente do backend.

## Implantação e variáveis de ambiente

Configure frontend e backend como projetos separados na Vercel, apontando cada projeto para sua respectiva pasta (`frontend` e `backend`). O `recommendation-service` é publicado como Web Service no Render, a partir da pasta `recommendation-service` (comando de início `npm start`). Cadastre as variáveis nos ambientes de implantação; não versionar arquivos `.env` nem segredos.

| Aplicação | Variável | Uso |
| --- | --- | --- |
| Frontend | `NEXT_PUBLIC_API_URL` | URL base pública do backend implantado; sem sufixo `/api` |
| Backend | `DATABASE_URL` | URL PostgreSQL do Supabase usada pelo Prisma |
| Backend | `DIRECT_URL` | URL direta do PostgreSQL configurada para tarefas de migração pelo Prisma |
| Backend | `JWT_SECRET` | Segredo obrigatório para assinar e verificar tokens |
| Backend | `PORT` | Porta do servidor; opcional, padrão `3000` |
| Backend | `RECOMMENDATION_SERVICE_URL` | URL pública do serviço de recomendação no Render, sem barra final |
| Backend | `REDIS_URL` | Opcional. URL do Redis (ex.: Upstash, plano gratuito). Sem ela, cache em memória |
| Backend | `CACHE_ENABLED` / `CACHE_TTL_SECONDS` | Opcionais. Liga ou desliga o cache (padrão `true`) e define o TTL (padrão `60`) |
| Backend | `JOB_WORKER_ENABLED` / `JOB_POLL_INTERVAL_MS` | Opcionais. Worker contínuo da fila fora da Vercel (padrão `true`, a cada `5000` ms) |

As alterações do schema e as migrações estão em `backend/prisma/`.

**Migrações automáticas no deploy:** o script `build` do backend roda `backend/scripts/migrate-on-deploy.cjs` entre o `prisma generate` e o `tsc`. No deploy de **produção**, a Vercel aplica as migrações pendentes no Supabase (`prisma migrate deploy`) antes de compilar, usando as variáveis `DATABASE_URL` e `DIRECT_URL` já cadastradas no projeto. Nos deploys de **Preview** (os de pull request), a etapa é pulada, porque previews não devem alterar o banco de produção. As migrações do projeto só adicionam estruturas, e o `migrate deploy` aplica cada uma apenas uma vez.

- Se o banco não estiver acessível durante o build (por exemplo, `DIRECT_URL` ausente ou conexão recusada), o build falha e a Vercel **mantém a versão anterior no ar**. Nesse caso, confira se `DIRECT_URL` usa a URL do **Session pooler** do Supabase (Project → Connect), que aceita conexões IPv4. Outra saída é rodar `npx prisma migrate deploy` manualmente, com o `.env` apontando para o Supabase.
- Para compilar sem acessar o banco (por exemplo, numa máquina sem o Postgres rodando), use `npm run build:no-migrate`. A seed (`npm run db:seed`) destina-se a dados iniciais/de demonstração; revise o conteúdo antes de executá-la em qualquer banco compartilhado ou de produção.

## API

O backend registra as rotas diretamente na raiz:

| Área | Prefixo |
| --- | --- |
| Autenticação | `/auth` |
| Usuários e perfis | `/users` |
| Artesãos | `/artisans` |
| Produtos | `/products` |
| Carrinho | `/cart` |
| Finalização de compras | `/purchases` |
| Pedidos | `/orders` e `/artisan/orders` |
| Avaliações | `/reviews` |
| Painel administrativo | `/admin/dashboard` e `/admin/jobs` |
| Notificações | `/notifications` |
| Recomendações | `/recommendations` |
| Swagger UI | `/docs` |

A referência completa dos métodos, payloads, permissões e respostas está em [`/docs`](https://marketplace-integrador-backend.vercel.app/docs), com o servidor de produção já selecionado para testes pelo "Try it out". A especificação OpenAPI em JSON fica em `/docs/swagger.json`.

Exemplos de requisição:

```bash
# Busca e filtros da vitrine
curl "https://marketplace-integrador-backend.vercel.app/products?q=barro&region=Agreste"

# Recomendações
curl "https://marketplace-integrador-backend.vercel.app/recommendations?limit=4"
```

Resposta resumida de `/recommendations`:

```json
{
  "strategy": "content_based_tfidf",
  "items": [
    { "id": 312, "name": "Xilogravura - O Frevo", "price": 220, "technique": "Xilogravura em umburana", "region": "Agreste" }
  ]
}
```

## Estrutura do repositório

```text
.
├── backend/
│   ├── prisma/                  # schema, migrações e seed
│   └── src/
│       ├── routes/              # endpoints Express
│       ├── services/            # regras e coordenação dos fluxos
│       ├── repositories/        # persistência via Prisma
│       ├── entities/            # entidades do domínio
│       ├── dto/                 # contratos de entrada
│       ├── middleware/          # autenticação e erros
│       ├── config/              # auth, cache (Redis/memória) e Swagger
│       ├── jobs/                # montagem das notificações da fila
│       └── utils/               # header X-Cache e execução em segundo plano
│   ├── scripts/                 # verificação de ponta a ponta (cache + fila)
│   └── tests/                   # testes unitários (node:test)
├── frontend/
│   └── src/
│       ├── app/                 # páginas e rotas Next.js
│       ├── components/          # componentes compartilhados
│       ├── hooks/               # estado e lógica de interface
│       ├── services/            # chamadas à API
│       ├── store/               # estado global
│       └── types/               # tipos TypeScript
├── recommendation-service/      # serviço de recomendação (Render) com Worker Threads
├── docs/                        # ADRs e documentação técnica
├── docs-fccpd/                  # relatório e evidências do serviço de recomendação
└── docker-compose.yml           # PostgreSQL local
```

## Comandos úteis

```bash
# Backend
cd backend
npm run build
npm start
npm run prisma:generate
npm run prisma:migrate
npm run prisma:studio

# Frontend
cd frontend
npm run lint
npm run build

# Benchmark do serviço de recomendação
cd recommendation-service
node src/benchmark.cjs
```

O backend tem testes unitários (`npm test`) e uma verificação de ponta a ponta do cache e da fila (`npm run verify:cache-async`). Veja a seção [Testes](#testes).

## Documentação adicional

- [Backend: instalação, autenticação e endpoints](./backend/README.md)
- [Arquitetura do serviço de recomendação](./recommendation-service/ARCHITECTURE.md)
- [Benchmark do serviço de recomendação](./recommendation-service/benchmarks/README.md)
- [ADRs e decisões de arquitetura](./docs/adr/)

## Convenções

- **Branches:** `main` para produção, `develop` para integração e branches `feature/...`, `fix/...` ou `hotfix/...`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- **Pull Requests:** direcionar para `develop`, relacionar a história correspondente e incluir revisão.

## Trello (Controle de Atividades e Entregas)

Link do Trello: https://trello.com/b/0w7zzyix/manoa-marketplace-integrador

## Vídeo Demonstrativo 

https://drive.google.com/file/d/1sGFRCWgpoDdhikiaoDKkaWpmd1vjF8xN/view?usp=sharing  

## Apresentação do Pitch (Slides)
https://docs.google.com/presentation/d/1MjRjPbQ7PuAbSE9-8_CPqcn1uqYB5rZ8VHPrwk5078o/edit?usp=sharing

