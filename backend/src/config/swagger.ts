import swaggerJsdoc from "swagger-jsdoc";

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Manoa Marketplace API",
      version: "1.0.0",
      description:
        "API do marketplace Manoa (Projeto Origem) para o artesanato de Pernambuco: vitrine, catálogo, artesãos, carrinho, pedidos, avaliações, painel administrativo e recomendações. Rotas protegidas exigem o header `Authorization: Bearer <token>`, obtido em `POST /auth/login`.\n\n**Cache:** `GET /products`, `GET /products/{id}` e `GET /admin/dashboard` usam cache de leitura (Redis ou memória) e informam o resultado no header `X-Cache` (`HIT`, `MISS` ou `BYPASS`). Escritas em produtos, pedidos, avaliações e usuários invalidam o cache.\n\n**Assíncrono:** cada pedido criado ou mudança de status grava uma tarefa na fila `jobs` (na mesma transação). Um processador fora do ciclo da requisição gera as notificações de comprador e artesão, consultáveis em `GET /notifications`.",
    },
    servers: [
      {
        url: "https://marketplace-integrador-backend.vercel.app",
        description: "Produção (Vercel)",
      },
      {
        url: "http://localhost:3000",
        description: "Servidor local",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      headers: {
        XCache: {
          description: "Resultado do cache de leitura: HIT (veio do cache), MISS (consultou o banco e gravou no cache) ou BYPASS (cache desligado ou indisponível).",
          schema: { type: "string", enum: ["HIT", "MISS", "BYPASS"] },
        },
      },
      responses: {
        BadRequest: {
          description: "Dados inválidos ou regra de negócio não atendida.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        Unauthorized: {
          description: "Token ausente, inválido ou expirado.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        Forbidden: {
          description: "Usuário autenticado sem permissão para o recurso.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        NotFound: {
          description: "Registro ou endpoint não encontrado.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
        InternalServerError: {
          description: "Erro interno do servidor.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
            },
          },
        },
      },
      schemas: {
        Notification: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            type: { type: "string", example: "order.created" },
            title: { type: "string", example: "Novo pedido #722759" },
            message: { type: "string", example: "Camila Ferreira comprou 1 peça(s): 1x Casal de Noivos em Barro. Subtotal R$ 180,00." },
            orderId: { type: "string", nullable: true },
            read: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        NotificationFeed: {
          type: "object",
          properties: {
            unreadCount: { type: "integer" },
            items: { type: "array", items: { $ref: "#/components/schemas/Notification" } },
          },
        },
        JobOverview: {
          type: "object",
          properties: {
            cacheProvider: { type: "string", enum: ["redis", "memory", "disabled"] },
            counts: {
              type: "object",
              properties: {
                pending: { type: "integer" },
                processing: { type: "integer" },
                done: { type: "integer" },
                failed: { type: "integer" },
              },
            },
            recent: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  type: { type: "string", example: "order.created" },
                  payload: { type: "object", example: { orderId: "722759" } },
                  status: { type: "string", enum: ["pending", "processing", "done", "failed"] },
                  attempts: { type: "integer" },
                  lastError: { type: "string", nullable: true },
                  runAt: { type: "string", format: "date-time" },
                  processedAt: { type: "string", format: "date-time", nullable: true },
                },
              },
            },
          },
        },
        ErrorResponse: {
          type: "object",
          required: ["error"],
          properties: {
            error: { type: "string" },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", format: "password" },
          },
        },
        RegisterRequest: {
          type: "object",
          required: ["name", "email", "password"],
          properties: {
            name: { type: "string" },
            email: { type: "string", format: "email" },
            password: { type: "string", format: "password" },
            role: { type: "string", enum: ["client", "artisan"] },
            avatarUrl: { type: "string", nullable: true },
            phone: { type: "string", nullable: true },
            cpf: { type: "string", nullable: true },
            address: { type: "object", nullable: true },
            craft: { type: "string", nullable: true },
            craftYears: { type: "string", nullable: true },
            quote: { type: "string", nullable: true },
            location: { type: "string", nullable: true },
            polo: { type: "string", nullable: true },
            region: { type: "string", nullable: true },
            totalWorks: { type: "integer", nullable: true },
            culturalSeal: { type: "boolean", nullable: true },
          },
        },
        Product: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            price: { type: "number" },
            category: { type: "string" },
            technique: { type: "string", nullable: true },
            location: { type: "string" },
            region: { type: "string", nullable: true },
            image: { type: "string", nullable: true },
            description: { type: "string", nullable: true },
            story: { type: "string", nullable: true },
            quantity: { type: "integer" },
            active: { type: "boolean" },
            available: { type: "boolean" },
          },
        },
        CreateProductRequest: {
          type: "object",
          required: ["name", "category", "technique", "location", "price", "quantity"],
          properties: {
            name: { type: "string" },
            category: { type: "string" },
            technique: { type: "string" },
            location: { type: "string" },
            price: { type: "number" },
            quantity: { type: "integer", minimum: 0 },
            region: { type: "string", nullable: true },
            description: { type: "string" },
            story: { type: "string", nullable: true },
            image: { type: "string", format: "binary" },
          },
        },
        StockUpdateRequest: {
          type: "object",
          required: ["quantity"],
          properties: {
            quantity: { type: "integer", minimum: 0 },
            stock: { type: "integer", minimum: 0, deprecated: true },
          },
        },
        CartItemRequest: {
          type: "object",
          required: ["productId", "quantity"],
          properties: {
            productId: { type: "integer" },
            quantity: { type: "integer", minimum: 1 },
          },
        },
        PurchaseRequest: {
          type: "object",
          properties: {
            shippingAddress: { type: "object" },
            paymentMethod: { type: "string", enum: ["pix", "credit_card", "boleto"] },
            items: {
              type: "array",
              items: {
                type: "object",
                required: ["productId", "quantity"],
                properties: {
                  productId: { type: "integer" },
                  quantity: { type: "integer", minimum: 1 },
                },
              },
            },
          },
        },
        ReviewRequest: {
          type: "object",
          required: ["productId", "rating", "comment"],
          properties: {
            productId: { type: "integer" },
            orderId: { type: "string", nullable: true },
            rating: { type: "integer", minimum: 1, maximum: 5 },
            comment: { type: "string" },
          },
        },
        RecommendationResponse: {
          type: "object",
          required: ["strategy", "items"],
          properties: {
            strategy: {
              type: "string",
              description:
                "Estratégia usada pelo serviço de recomendação (ex.: content_based_tfidf).",
              example: "content_based_tfidf",
            },
            items: {
              type: "array",
              items: { $ref: "#/components/schemas/Product" },
            },
          },
        },
        ArtisanOrderStatusRequest: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: ["pending", "processing", "shipped"],
            },
          },
        },
      },
    },
    tags: [
      { name: "Sistema" },
      { name: "Autenticação" },
      { name: "Produtos" },
      { name: "Artesãos" },
      { name: "Carrinho" },
      { name: "Pedidos" },
      { name: "Avaliações" },
      { name: "Administração" },
      {
        name: "Notificações",
        description: "Notificações geradas de forma assíncrona pela fila de tarefas (pedido criado, mudança de status).",
      },
      {
        name: "Recomendações",
        description:
          "Integração com o recommendation-service (Render), que calcula sugestões por TF-IDF e similaridade de cosseno com Worker Threads.",
      },
    ],
    paths: {
      "/": {
        get: {
          tags: ["Sistema"],
          summary: "Verificar disponibilidade da API",
          responses: { 200: { description: "API online" } },
        },
      },
      "/artisans": {
        get: {
          tags: ["Artesãos"],
          summary: "Listar todos os artesãos ativos",
          parameters: [
            { name: "craft", in: "query", schema: { type: "string" }, description: "Filtrar por técnica artesanal" },
            { name: "location", in: "query", schema: { type: "string" }, description: "Filtrar por localidade" },
            { name: "region", in: "query", schema: { type: "string" }, description: "Filtrar por região" },
          ],
          responses: {
            200: { description: "Lista pública de artesãos ativos" },
            500: { $ref: "#/components/responses/InternalServerError" },
          },
        },
      },
      "/artisans/{id}": {
        get: {
          tags: ["Artesãos"],
          summary: "Consultar um artesão ativo",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            200: { description: "Dados públicos do artesão" },
            404: { description: "Artesão não encontrado" },
          },
        },
      },
      "/artisans/{id}/products": {
        get: {
          tags: ["Artesãos"],
          summary: "Listar produtos ativos de um artesão",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 24, default: 12 } },
          ],
          responses: {
            200: { description: "Produtos ativos paginados do artesão" },
            400: { $ref: "#/components/responses/BadRequest" },
            404: { $ref: "#/components/responses/NotFound" },
            500: { $ref: "#/components/responses/InternalServerError" },
          },
        },
      },
      "/auth/register": {
        post: {
          tags: ["Autenticação"],
          summary: "Cadastrar usuário",
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/RegisterRequest" } } } },
          responses: {
            201: { description: "Usuário criado" },
            400: { $ref: "#/components/responses/BadRequest" },
            500: { $ref: "#/components/responses/InternalServerError" },
          },
        },
      },
      "/auth/login": {
        post: {
          tags: ["Autenticação"],
          summary: "Autenticar usuário",
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } } } },
          responses: {
            200: { description: "Token JWT" },
            400: { $ref: "#/components/responses/BadRequest" },
            401: { $ref: "#/components/responses/Unauthorized" },
            500: { $ref: "#/components/responses/InternalServerError" },
          },
        },
      },
      "/auth/me": {
        get: {
          tags: ["Autenticação"],
          summary: "Consultar usuário autenticado",
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description:
                "Dados cadastrais do usuário autenticado, incluindo endereço, telefone e CPF.",
            },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { $ref: "#/components/responses/Forbidden" },
            500: { $ref: "#/components/responses/InternalServerError" },
          },
        },
      },
      "/products": {
        get: {
          tags: ["Produtos"],
          summary: "Listar vitrine",
          parameters: [
            { name: "q", in: "query", schema: { type: "string", maxLength: 150 }, description: "Busca textual por nome, técnica, material ou território" },
            { name: "category", in: "query", schema: { type: "string", maxLength: 100 }, description: "Filtrar por categoria" },
            { name: "technique", in: "query", schema: { type: "string", maxLength: 100 }, description: "Filtrar por técnica (alias aceito: techniqueName)" },
            { name: "region", in: "query", schema: { type: "string", maxLength: 100 }, description: "Filtrar por região de Pernambuco" },
            { name: "location", in: "query", schema: { type: "string", maxLength: 150 }, description: "Filtrar por município/localidade" },
          ],
          responses: {
            200: { description: "Lista de produtos ativos", headers: { "X-Cache": { $ref: "#/components/headers/XCache" } }, content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Product" } } } } },
            400: { $ref: "#/components/responses/BadRequest" },
          },
        },
        post: {
          tags: ["Produtos"],
          summary: "Cadastrar produto",
          security: [{ bearerAuth: [] }],
          requestBody: { required: true, content: { "multipart/form-data": { schema: { $ref: "#/components/schemas/CreateProductRequest" } } } },
          responses: { 201: { description: "Produto criado" }, 400: { description: "Dados inválidos" }, 403: { description: "Sem permissão" } },
        },
      },
      "/products/{id}": {
        get: {
          tags: ["Produtos"],
          summary: "Consultar detalhes do produto",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: { description: "Detalhes do produto", headers: { "X-Cache": { $ref: "#/components/headers/XCache" } }, }, 404: { description: "Produto não encontrado" } },
        },
        put: {
          tags: ["Produtos"],
          summary: "Atualizar dados de um produto",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "category", "price"],
                  properties: {
                    name: { type: "string" },
                    category: { type: "string" },
                    price: { type: "number" },
                    location: { type: "string" },
                    region: { type: "string", nullable: true },
                    description: { type: "string" },
                    story: { type: "string", nullable: true },
                    image: { type: "string" },
                    quantity: { type: "integer", minimum: 0 },
                  },
                },
              },
            },
          },
          responses: { 200: { description: "Produto atualizado" }, 400: { description: "Dados inválidos" }, 403: { description: "Produto de outro artesão" }, 404: { description: "Produto não encontrado" } },
        },
      },
      "/products/mine": {
        get: {
          tags: ["Produtos"],
          summary: "Listar produtos do artesão autenticado",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Catálogo do artesão" }, 403: { description: "Somente artesãos" } },
        },
      },
      "/products/{id}/status": {
        patch: {
          tags: ["Produtos"],
          summary: "Ativar ou desativar um produto",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { type: "object", required: ["active"], properties: { active: { type: "boolean" } } } } },
          },
          responses: { 200: { description: "Status atualizado" }, 400: { description: "Dados inválidos" }, 403: { description: "Produto de outro artesão" }, 404: { description: "Produto não encontrado" } },
        },
      },
      "/products/{id}/stock": {
        patch: {
          tags: ["Produtos"],
          summary: "Atualizar estoque",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/StockUpdateRequest" } } } },
          responses: { 200: { description: "Estoque atualizado" }, 400: { description: "Quantidade inválida" }, 403: { description: "Sem permissão" }, 404: { description: "Produto não encontrado" } },
        },
        get: {
          tags: ["Produtos"],
          summary: "Consultar estoque de um produto próprio",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: { description: "Dados de estoque" }, 403: { description: "Produto de outro artesão" }, 404: { description: "Produto não encontrado" } },
        },
      },
      "/users/{id}/profile": {
        get: {
          tags: ["Artesãos"],
          summary: "Consultar perfil público do artesão",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 24, default: 12 } },
          ],
          responses: { 200: { description: "Perfil e catálogo paginado" }, 404: { description: "Artesão não encontrado" } },
        },
      },
      "/users": {
        get: {
          tags: ["Administração"],
          summary: "Listar usuários",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Lista de usuários" },
            403: { description: "Somente administradores" },
          },
        },
      },
      "/users/{id}/status": {
        patch: {
          tags: ["Administração"],
          summary: "Ativar ou desativar uma conta",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["active"],
                  properties: {
                    active: { type: "boolean" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "Status da conta atualizado" },
            400: { description: "Valor inválido ou tentativa de desativar a própria conta" },
            403: { description: "Somente administradores" },
            404: { description: "Usuário não encontrado" },
          },
        },
      },
      "/users/me/profile": {
        patch: {
          tags: ["Artesãos"],
          summary: "Atualizar perfil do artesão",
          security: [{ bearerAuth: [] }],
          requestBody: { required: true, content: { "multipart/form-data": { schema: { type: "object", properties: { avatar: { type: "string", format: "binary" }, quote: { type: "string" }, location: { type: "string" }, culturalSeal: { type: "boolean" } } } } } },
          responses: { 200: { description: "Perfil atualizado" }, 403: { description: "Sem permissão" } },
        },
      },
      "/cart": {
        get: {
          tags: ["Carrinho"],
          summary: "Consultar carrinho",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Carrinho atual" } },
        },
        delete: {
          tags: ["Carrinho"],
          summary: "Limpar carrinho",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Carrinho vazio" } },
        },
      },
      "/cart/items": {
        post: {
          tags: ["Carrinho"],
          summary: "Adicionar item ao carrinho",
          security: [{ bearerAuth: [] }],
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/CartItemRequest" } } } },
          responses: { 201: { description: "Item adicionado" }, 400: { description: "Quantidade ou estoque inválido" } },
        },
      },
      "/cart/items/{productId}": {
        put: {
          tags: ["Carrinho"],
          summary: "Alterar quantidade de um item",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "productId", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["quantity"],
                  properties: { quantity: { type: "integer", minimum: 1 } },
                },
              },
            },
          },
          responses: { 200: { description: "Quantidade atualizada" }, 400: { description: "Quantidade inválida" }, 404: { description: "Item não encontrado" } },
        },
        delete: {
          tags: ["Carrinho"],
          summary: "Remover item do carrinho",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "productId", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: { description: "Item removido" }, 404: { description: "Item não encontrado" } },
        },
      },
      "/purchases/finalize": {
        post: {
          tags: ["Pedidos"],
          summary: "Finalizar compra simulada",
          security: [{ bearerAuth: [] }],
          requestBody: { content: { "application/json": { schema: { $ref: "#/components/schemas/PurchaseRequest" } } } },
          parameters: [
            { name: "Idempotency-Key", in: "header", required: false, schema: { type: "string" } },
          ],
          responses: { 201: { description: "Pedido aprovado" }, 400: { description: "Carrinho ou estoque inválido" } },
        },
      },
      "/orders": {
        get: {
          tags: ["Pedidos"],
          summary: "Listar pedidos do comprador",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Pedidos do usuário autenticado" } },
        },
      },
      "/orders/{id}": {
        get: {
          tags: ["Pedidos"],
          summary: "Consultar pedido do comprador",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Pedido encontrado" }, 404: { description: "Pedido não encontrado" } },
        },
      },
      "/artisan/orders": {
        get: {
          tags: ["Pedidos"],
          summary: "Listar pedidos recebidos pelo artesão",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Pedidos relacionados ao artesão" } },
        },
      },
      "/artisan/orders/{id}": {
        get: {
          tags: ["Pedidos"],
          summary: "Consultar pedido recebido pelo artesão",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Pedido encontrado" }, 403: { description: "Pedido de outro artesão" }, 404: { description: "Pedido não encontrado" } },
        },
      },
      "/artisan/orders/{id}/status": {
        patch: {
          tags: ["Pedidos"],
          summary: "Atualizar status do pedido",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/ArtisanOrderStatusRequest" } } } },
          responses: { 200: { description: "Status atualizado" }, 400: { description: "Status inválido" }, 403: { description: "Sem permissão" } },
        },
      },
      "/reviews": {
        post: {
          tags: ["Avaliações"],
          summary: "Criar avaliação",
          security: [{ bearerAuth: [] }],
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewRequest" } } } },
          responses: { 201: { description: "Avaliação criada" }, 403: { description: "Compra não autorizada" } },
        },
      },
      "/products/{id}/reviews": {
        get: {
          tags: ["Avaliações"],
          summary: "Listar avaliações do produto",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: { description: "Avaliações e média" }, 404: { description: "Produto não encontrado" } },
        },
        post: {
          tags: ["Avaliações"],
          summary: "Avaliar produto comprado",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["rating", "comment"],
                  properties: {
                    rating: { type: "integer", minimum: 1, maximum: 5 },
                    comment: { type: "string" },
                    orderId: { type: "string", nullable: true },
                  },
                },
              },
            },
          },
          responses: { 201: { description: "Avaliação criada" }, 400: { description: "Dados inválidos" }, 403: { description: "Compra não autorizada" }, 404: { description: "Produto não encontrado" } },
        },
      },
      "/reviews/product/{productId}": {
        get: {
          tags: ["Avaliações"],
          summary: "Listar avaliações por identificador do produto",
          parameters: [{ name: "productId", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: { description: "Avaliações e média" }, 404: { description: "Produto não encontrado" } },
        },
      },
      "/recommendations": {
        get: {
          tags: ["Recomendações"],
          summary: "Listar produtos recomendados",
          description:
            "Busca os produtos ativos no banco e os envia ao recommendation-service (variável RECOMMENDATION_SERVICE_URL), que devolve as sugestões ordenadas por TF-IDF e similaridade de cosseno. Rota pública. Se o serviço não responder em 15 s, a API devolve 500 e o frontend usa um fallback local (mais bem avaliados com estoque).",
          parameters: [
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 50, default: 8 },
              description: "Quantidade de sugestões (valores fora do intervalo são ajustados para 1–50)",
            },
          ],
          responses: {
            200: {
              description: "Produtos recomendados",
              content: { "application/json": { schema: { $ref: "#/components/schemas/RecommendationResponse" } } },
            },
            400: { $ref: "#/components/responses/BadRequest" },
            500: { $ref: "#/components/responses/InternalServerError" },
          },
        },
      },
      "/admin/dashboard": {
        get: {
          tags: ["Administração"],
          summary: "Consultar indicadores globais",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "startDate", in: "query", schema: { type: "string", format: "date" } },
            { name: "endDate", in: "query", schema: { type: "string", format: "date" } },
          ],
          responses: { 200: { description: "KPIs e produtos mais vendidos", headers: { "X-Cache": { $ref: "#/components/headers/XCache" } }, }, 403: { description: "Somente administradores" } },
        },
      },
      "/admin/jobs": {
        get: {
          tags: ["Administração"],
          summary: "Acompanhar a fila de tarefas assíncronas",
          description: "Contagem por status (pending, processing, done, failed), as 20 tarefas mais recentes e o provedor de cache em uso.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Situação da fila", content: { "application/json": { schema: { $ref: "#/components/schemas/JobOverview" } } } },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { description: "Somente administradores" },
          },
        },
      },
      "/admin/jobs/process": {
        post: {
          tags: ["Administração"],
          summary: "Processar a fila agora",
          description: "Executa as tarefas pendentes, inclusive as reagendadas após falha. Útil na Vercel, onde não há worker contínuo.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Resultado do processamento", content: { "application/json": { schema: { type: "object", properties: { processed: { type: "integer" }, failed: { type: "integer" } } } } } },
            403: { description: "Somente administradores" },
          },
        },
      },
      "/notifications": {
        get: {
          tags: ["Notificações"],
          summary: "Listar minhas notificações",
          description: "As 20 notificações mais recentes do usuário logado e o total de não lidas.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: "Notificações", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationFeed" } } } },
            401: { $ref: "#/components/responses/Unauthorized" },
          },
        },
      },
      "/notifications/{id}/read": {
        patch: {
          tags: ["Notificações"],
          summary: "Marcar notificação como lida",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
          responses: { 200: { description: "Notificação marcada como lida" }, 404: { description: "Notificação não encontrada" } },
        },
      },
      "/notifications/read-all": {
        patch: {
          tags: ["Notificações"],
          summary: "Marcar todas como lidas",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Quantidade atualizada", content: { "application/json": { schema: { type: "object", properties: { updated: { type: "integer" } } } } } } },
        },
      },
    },
  },
  apis: [],
});
