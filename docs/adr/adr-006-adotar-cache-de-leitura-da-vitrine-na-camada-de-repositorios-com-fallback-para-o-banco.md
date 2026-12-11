# ADR-006: Adotar cache de leitura da vitrine na camada de repositórios com fallback para o banco

- **Status:** Aceita (implementada em 2026-12-11; ver "Implementação")
- **Data:** 2026-11-30
- **Autor:** JOSE LEANDRO VENTURA ROCHA DA SILVA (jlvrs@cesar.school)
- **Turma:** Embarque (segundas)
- **Projeto:** Origem · marketplace da economia criativa e do artesanato de Pernambuco

## Contexto

O Projeto Origem é um marketplace de artesanato desenvolvido por uma equipe pequena de estudantes no prazo de um semestre letivo, com orçamento zero de infraestrutura (hospedagem gratuita) e stack acordada com as disciplinas de Desenvolvimento Web e Banco de Dados (Node.js/Express, TypeScript, Prisma ORM e PostgreSQL). Como a vitrine (listagem, busca, filtros e detalhe de produtos) concentra a maior parte do tráfego e é formada por leituras repetidas e pouco alteradas, a prioridade arquitetural é garantir desempenho nessas consultas sem comprometer a consistência do checkout, já tratada nos ADR-004 e ADR-005.

## Preocupações

desempenho, tempo de resposta, disponibilidade, tolerância a falhas, consistência dos dados exibidos, prazo, custo de infraestrutura, manutenibilidade, testabilidade

## Decisão

Adotar cache de leitura (Cache-Aside) em Redis para as consultas públicas da vitrine, implementado na camada de repositórios por meio de um repositório decorador (CachedProductRepository) que envolve o ProductRepository e mantém a mesma interface, com TTL curto, invalidação explícita após escritas e fallback automático para o PostgreSQL em caso de falha do Redis.

## Justificativa

A camada de repositórios já isola o acesso a dados, o que permite inserir o cache sem alterar serviços nem rotas e mantendo a dependência em uma única direção. O PostgreSQL continua sendo a única fonte de verdade, e o cache é descartável. Como o checkout valida o estoque sempre no banco dentro da transação (ADR-004 e ADR-005), um estoque levemente desatualizado na vitrine pode no máximo gerar uma mensagem de indisponibilidade ao finalizar a compra, nunca uma venda duplicada. Diante de uma falha ou lentidão do Redis, a leitura segue direto para o banco, reduzindo o desempenho, mas não a disponibilidade. O Redis roda no Docker Compose e pode usar plano gratuito de provedor, sem custo de infraestrutura.

## Consequências

Positivas: menor latência e menor carga no banco nas leituras da vitrine, vitrine funcionando mesmo com o Redis fora do ar, nenhuma mudança nas camadas de serviço e rotas, cache desligável por variável de ambiente.
Negativas: dados da vitrine podem ficar desatualizados até o fim do TTL, a invalidação do cache exige disciplina e testes, e há um componente a mais para operar e monitorar. Além disso, o cache só vale para leituras e escritas que passam pelo ProductRepository: acessos diretos ao Prisma feitos por outros services (como carrinho, avaliações e compra, apontados no ADR-001) não passam pelo cache nem pela invalidação, e precisam ser migrados para o repositório ou invalidar as chaves manualmente.

## Alternativas consideradas

Sem cache (apenas índices e consultas otimizadas): mais simples e sem risco de dado desatualizado, mas mantém toda a leitura pública competindo com as escritas do checkout. Pode complementar a decisão, mas não a substitui.
Cache em memória do processo: dispensa infraestrutura extra, mas cada instância teria seu próprio cache e perderia os dados a cada reinício. Fica como contingência caso o Redis não possa ser hospedado gratuitamente.
CQRS: separaria os modelos de leitura e escrita, mas exige sincronização entre eles e gera consistência eventual, complexidade desproporcional para uma equipe pequena e um semestre de prazo.
Orientado a Eventos: a vitrine só lê dados e não precisa reagir a fatos publicados, e isso traria filas

## Rastreabilidade

**Atributo de qualidade:** Eficiência de desempenho · Comportamento temporal

**Cenário que originou a decisão:**

> Durante a operação normal do marketplace em produção, com um catálogo de 1.000 produtos, 200 compradores navegam simultaneamente pela vitrine filtrando produtos por categoria (GET /products). O sistema atende a maioria das requisições pelo cache, com p95 abaixo de 300 ms e taxa de acerto de no mínimo 80%. Com o Redis indisponível, o sistema consulta o PostgreSQL diretamente, sem erros 5xx causados pelo cache e com p95 abaixo de 800 ms.

**Padrão arquitetural adotado:** Camadas

**Táticas empacotadas:** Encapsular responsabilidades por faixa; Usar intermediário entre camadas

Módulos afetados: backend/src/repositories/product.repository.ts, backend/src/repositories/cached-product.repository.ts (novo), backend/src/services/product.service.ts (invalidação após escrita), backend/src/config/redis.ts (novo) e backend/src/routes/product.routes.ts.

## Verificação

- **Teste do cenário:** Teste de carga (autocannon ou k6) com 200 conexões simultâneas em GET /products e cache aquecido: verifica-se p95 < 300 ms e taxa de acerto ≥ 80%. Em seguida, com o Redis parado (docker compose stop), repete-se a carga: verifica-se 0 respostas 5xx causadas pelo cache e p95 < 800 ms. Um teste de integração complementar edita o preço de um produto e confirma que a leitura seguinte já retorna o valor novo, sem esperar o TTL.

## Implementação

O cache foi implementado com dois ajustes em relação à proposta original:

1. **Camada:** o Cache-Aside ficou na camada de **serviços** (`ProductService.listCached`, `ProductService.getPublicByIdCached` e `DashboardService.getIndicatorsCached`), e não num `CachedProductRepository`. Assim o controller recebe o resultado do cache (`HIT`, `MISS` ou `BYPASS`) e o expõe no header `X-Cache`, que serve de evidência na aba Network. A invalidação também fica nos serviços, que já concentram as escritas (ADR-004 e ADR-005).
2. **Provedor:** Redis quando `REDIS_URL` está configurada e, sem ela, cache em memória do processo, que era a alternativa de contingência listada acima. O cache pode ser desligado com `CACHE_ENABLED=false`.

| Ponto | Chave | Invalidado por |
| --- | --- | --- |
| Vitrine, busca e filtros (`GET /products`) | `products:list:{filtros}` | criação, edição, status e estoque de produto; compra; avaliação; ativar ou desativar usuário |
| Detalhe do produto (`GET /products/{id}`) | `products:detail:{id}` | idem |
| Indicadores do admin (`GET /admin/dashboard`) | `dashboard:indicators:{período}` | os mesmos casos, mais mudança de status de pedido e conclusão de tarefas da fila |

Arquivos: `backend/src/config/cache.ts`, `backend/src/utils/cache-response.ts`, `backend/src/services/product.service.ts`, `backend/src/services/dashboard.service.ts`.

**Verificação realizada:** `npm test` (testes unitários de HIT/MISS, TTL, invalidação por prefixo e fallback quando o provedor falha) e `npm run verify:cache-async` (de ponta a ponta contra a API). Com o Redis parado, a API continuou respondendo HTTP 200 com `X-Cache: BYPASS`.

---

_Gerado pelo estudo dirigido de Arquitetura de Software · ADS020 · 2026.2._
