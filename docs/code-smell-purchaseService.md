# Revisão Crítica de Código e Análise de Refatoração — `PurchaseService`

- **Módulo Analisado:** `src/services/PurchaseService.ts` (método `finalizePurchase`)
- **Decisão:** **Manter a implementação atual (Não Refatorar)**

---

## 1. Identificação do Code Smell e Localização

Durante a revisão crítica do backend do marketplace **Origem/Manoa**, identificou-se no método `PurchaseService.finalizePurchase` a ocorrência de **Quebra de Abstração de Camadas (*Layer Violation* / Acoplamento ao ORM)** associada a um **Método Longo de Orquestração (*Long Method*)**.

### Descrição do Problema no Código
Embora a arquitetura do projeto adote a separação em três camadas (`Routes -> Services -> Repositories`), o método `finalizePurchase` executa chamadas diretas ao cliente Prisma para manipulação do carrinho de compras (`prisma.cart.findUnique` e `tx.cart.deleteMany`), enquanto outras entidades do mesmo fluxo utilizam repositórios dedicados (`ProductRepository`, `OrderRepository` e `OrderItemRepository`). Além disso, o método concentra múltiplas etapas do fechamento de compra:
1. Leitura e validação dos itens do carrinho;
2. Verificação de perfil e posse;
3. Congelamento do preço histórico (`unitPrice`);
4. Baixa atômica de estoque (`decrementStock`);
5. Criação do pedido e limpeza do carrinho dentro de `prisma.$transaction`.

---

## 2. Impactos Potenciais na Qualidade do Software

- **Acoplamento:** O `PurchaseService` possui acoplamento direto com a API do Prisma (`tx.cart`), tornando a camada de serviço dependente da sintaxe específica do ORM para operações de carrinho.
- **Coesão e Legibilidade:** A concentração de regras de negócio e queries de persistência no mesmo método eleva a complexidade ciclomática e exige maior atenção durante a leitura e revisão de código (*code review*).
- **Manutenibilidade e Extensibilidade:** Caso a estrutura de armazenamento do carrinho mude no futuro (por exemplo, migração para cache em memória/Redis), será necessário alterar diretamente a lógica transacional do `PurchaseService`.

---

## 3. Análise Crítica e Justificativa Técnica para Não Refatorar

Apesar da identificação válida do *code smell*, a decisão técnica fundamentada é **não refatorar o trecho no estágio atual do projeto**, pelos seguintes motivos:

1. **Preservação da Atomicidade Transacional (ACID) em Peças Únicas:**
   Conforme documentado no **ADR-004**, muitas peças artesanais do catálogo possuem estoque unitário (`quantity = 1`). A centralização das operações dentro de uma única transação (`prisma.$transaction`) no `PurchaseService` garante que a leitura do carrinho, o decremento atômico de estoque, a criação do pedido e a limpeza do carrinho ocorram de forma indivisível. Extrair a persistência do carrinho para um `CartRepository` externo exigiria propagar o contexto transacional (`Prisma.TransactionClient`) entre múltiplos repositórios, aumentando a complexidade estrutural sem ganho funcional imediato.
2. **Trade-off Arquitetural Consciente e Validado:**
   O acúmulo de orquestração no `PurchaseService` não é acidental, mas uma consequência prevista e aceita no ADR-004 para evitar condições de corrida (*race conditions*) em compras simultâneas, mantendo o sistema aderente à stack acordada sem infraestrutura distribuída (como filas ou mensageria).
3. **Estabilidade Comprovada por Testes e Custo-Benefício no Ciclo Semestral:**
   O fluxo atual já foi validado em testes de integridade e concorrência (garantindo zero pedidos duplicados e estoque sempre $\ge 0$ diante de requisições simultâneas). Como o código está estável, funcional e dentro de um escopo de entrega semestral com equipe enxuta, o risco de introduzir regressões na transação crítica supera os benefícios estéticos de um desacoplamento adicional neste momento.

---

## 4. Riscos, Limitações e Recomendações Futuras

- **Limitação aceita:** A equipe depende de disciplina em *code review* para evitar que novas queries diretas ao Prisma se espalhem por outros métodos da camada de `Services`.
- **Evolução futura (próxima release):** Caso o módulo de carrinho passe a suportar cupons, cálculo dinâmico de frete ou múltiplas origens de armazenamento, recomenda-se aplicar a técnica **Extract Class / Extract Repository** (`CartRepository` com injeção opcional de `tx`), acompanhada de suíte automatizada de testes de integração para o fluxo concorrente.
