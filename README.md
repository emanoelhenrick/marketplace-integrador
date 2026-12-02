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

O frontend e a API backend são implantados como aplicações separadas na Vercel. O banco de dados PostgreSQL é hospedado no Supabase.

```mermaid
flowchart LR
    U[Comprador, artesão ou administrador]
    FE[Frontend Next.js<br/>Vercel]
    API[API REST Express<br/>Vercel]
    DB[(PostgreSQL<br/>Supabase)]

    U -->|HTTPS| FE
    FE -->|HTTP/JSON + JWT Bearer| API
    API -->|Prisma| DB
```

O backend e o banco conversam diretamente: não há Redis, cache Redis, broker nem fila persistente de jobs em segundo plano. O fechamento de compra é síncrono e usa uma transação do PostgreSQL para validar o estoque, atualizar a quantidade e persistir pedido e itens.

## Funcionalidades

- **Comprador:** navegação e busca no catálogo, filtros, perfil de artesãos, carrinho persistido, checkout simulado, histórico de pedidos e avaliações.
- **Artesão:** perfil e catálogo próprios, cadastro e edição de produtos, controle de estoque e acompanhamento de pedidos.
- **Administrador:** gestão de usuários e painel com indicadores.
- **Recomendações:** no frontend atual, sugestões de cold start são calculadas a partir do catálogo obtido pela API, priorizando produtos compráveis com melhores avaliações.

## Stack e arquitetura

| Camada | Tecnologias | Responsabilidade |
| --- | --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, Zustand, Axios | Interface web e consumo da API |
| Backend | Node.js, TypeScript, Express | Rotas REST, autenticação JWT, regras de negócio e validação |
| Persistência | Prisma ORM, PostgreSQL no Supabase | Usuários, produtos, carrinhos, pedidos e avaliações |
| Documentação da API | Swagger / OpenAPI | Referência interativa dos endpoints |

O backend usa camadas de **rotas → serviços → repositórios**, com entidades, DTOs e middlewares compartilhados. O Prisma executa as operações de persistência e as transações do checkout. A autenticação usa JWT enviado no header `Authorization: Bearer <token>`.

### Serviço de recomendação opcional

O repositório também contém `recommendation-service`, um servidor Node.js separado que calcula pontuações com TF-IDF e similaridade de cosseno usando Worker Threads. A comunicação com ele é uma chamada HTTP síncrona: a requisição aguarda o resultado enquanto o WorkerPool distribui partes do cálculo entre threads. Esse agendamento em memória não persiste jobs nem executa tarefas em segundo plano após a resposta.

O endpoint backend `GET /recommendations?limit=8` encaminha o catálogo para esse serviço. Ele **não é necessário para o fluxo atual do frontend**, que calcula as sugestões de cold start localmente a partir de `GET /products`. Para usar o endpoint backend, é preciso executar ou hospedar o serviço e configurar `RECOMMENDATION_SERVICE_URL`; por padrão, o backend tenta `http://localhost:4000`.

## Executar localmente

### Requisitos

- Node.js 20 ou superior e npm.
- Docker, para iniciar um PostgreSQL local, ou uma instância PostgreSQL acessível.

### 1. Iniciar o banco

Na raiz do repositório:

```bash
docker compose up -d postgres
```

O Compose disponibiliza PostgreSQL em `localhost:5432`, com o banco `marketplace_integrador`. Para usar outro banco, configure as URLs correspondentes no backend.

### 2. Configurar e iniciar o backend

Em `backend/.env`, configure:

```env
PORT=3000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/marketplace_integrador?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/marketplace_integrador?schema=public"
JWT_SECRET="substitua-por-um-segredo-longo-e-aleatorio"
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

### Serviço de recomendação opcional

Para exercitar o endpoint backend de recomendações localmente, inicie o serviço em outro terminal:

```bash
cd recommendation-service
npm start
```

Ele inicia na porta `4000` por padrão, com verificação de saúde em `/health`. Se usar outra URL, configure `RECOMMENDATION_SERVICE_URL` no ambiente do backend.

## Implantação e variáveis de ambiente

Configure frontend e backend como projetos separados na Vercel, apontando cada projeto para sua respectiva pasta (`frontend` e `backend`). Cadastre as variáveis nos ambientes de implantação da Vercel; não versionar arquivos `.env` nem segredos.

| Aplicação | Variável | Uso |
| --- | --- | --- |
| Frontend | `NEXT_PUBLIC_API_URL` | URL base pública do backend implantado; sem sufixo `/api` |
| Backend | `DATABASE_URL` | URL PostgreSQL do Supabase usada pelo Prisma |
| Backend | `DIRECT_URL` | URL direta do PostgreSQL configurada para tarefas de migração pelo Prisma |
| Backend | `JWT_SECRET` | Segredo obrigatório para assinar e verificar tokens |
| Backend | `PORT` | Porta do servidor; opcional, padrão `3000` |
| Backend | `RECOMMENDATION_SERVICE_URL` | URL do serviço de recomendação, somente se o endpoint backend de recomendações for usado |

As alterações do schema e as migrações estão em `backend/prisma/`. Aplique as migrações antes de publicar uma versão do backend que dependa delas. A seed (`npm run db:seed`) destina-se a dados iniciais/de demonstração; revise o conteúdo antes de executá-la em qualquer banco compartilhado ou de produção.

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
| Painel administrativo | `/admin/dashboard` |
| Recomendações opcionais | `/recommendations` |
| Swagger UI | `/docs` |

A referência completa dos métodos, payloads, permissões e respostas está disponível em `/docs` na instância da API.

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
│       └── middleware/          # autenticação e erros
├── frontend/
│   └── src/
│       ├── app/                 # páginas e rotas Next.js
│       ├── components/          # componentes compartilhados
│       ├── hooks/               # estado e lógica de interface
│       ├── services/            # chamadas à API
│       ├── store/               # estado global
│       └── types/               # tipos TypeScript
├── recommendation-service/      # serviço opcional com Worker Threads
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

# Benchmark do serviço opcional
cd recommendation-service
node src/benchmark.cjs
```

O frontend e o backend não definem atualmente um script `test` nos seus `package.json`.

## Documentação adicional

- [Backend: instalação, autenticação e endpoints](./backend/README.md)
- [Arquitetura do serviço de recomendação](./recommendation-service/ARCHITECTURE.md)
- [Benchmark do serviço de recomendação](./recommendation-service/benchmarks/README.md)
- [ADRs e decisões de arquitetura](./docs/adr/)

## Convenções

- **Branches:** `main` para produção, `develop` para integração e branches `feature/...`, `fix/...` ou `hotfix/...`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- **Pull Requests:** direcionar para `develop`, relacionar a história correspondente e incluir revisão.
