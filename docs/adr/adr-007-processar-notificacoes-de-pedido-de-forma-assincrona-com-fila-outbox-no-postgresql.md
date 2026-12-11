# ADR-007: Processar notificações de pedido de forma assíncrona com fila (Outbox) no PostgreSQL

- **Status:** Aceita
- **Data:** 2026-12-11
- **Autor:** Equipe Manoa
- **Projeto:** Origem · marketplace da economia criativa e do artesanato de Pernambuco

## Contexto

Quando um pedido é criado, o comprador precisa de confirmação e cada artesão envolvido precisa saber quais peças dele foram vendidas. Quando o artesão muda o status do pedido, o comprador precisa ser avisado. Esse trabalho não deve atrasar nem comprometer o checkout: se a notificação falhar, a compra continua válida. Por outro lado, nenhuma notificação pode se perder ou ser enviada para um pedido que não foi confirmado.

O backend roda como função serverless na Vercel, em plano gratuito, onde não há processo contínuo para um worker tradicional.

## Decisão

Adotar uma fila de tarefas persistida no próprio PostgreSQL (tabela `jobs`, padrão **Transactional Outbox**):

1. `PurchaseService.finalizePurchase` grava a tarefa `order.created` **na mesma transação** que cria o pedido e baixa o estoque. `ArtisanOrderService.updateStatus` grava `order.status_changed`.
2. A resposta HTTP é enviada sem esperar as notificações. Em seguida, `runInBackground` dispara o processador (`waitUntil` na Vercel; event loop do Node fora dela).
3. `JobProcessorService` reserva as tarefas com `SELECT ... FOR UPDATE SKIP LOCKED`, executa o handler e marca a tarefa como `done` **na mesma transação** em que grava as notificações.
4. Em caso de falha, a tarefa volta para `pending` com backoff exponencial (5 s, 10 s, 20 s...) até `maxAttempts` (5). Depois disso fica `failed`, com o erro registrado em `lastError`.
5. Em servidor contínuo (local, Docker ou Render), um worker em `server.ts` consulta a fila a cada `JOB_POLL_INTERVAL_MS`. Na Vercel, o admin pode forçar o processamento com `POST /admin/jobs/process`.

## Justificativa

- **Consistência:** como a tarefa nasce na transação do pedido, compra desfeita não gera notificação e compra confirmada sempre gera.
- **Custo zero:** não exige Redis, RabbitMQ ou outro serviço; usa o banco que já existe.
- **Observabilidade:** a tabela `jobs` mostra o histórico de status, tentativas e erros, e o endpoint `GET /admin/jobs` expõe esse histórico.

## Consequências

Positivas: o checkout não espera as notificações, há retry automático, várias instâncias podem processar sem duplicar tarefas e a evidência é fácil de demonstrar.
Negativas: a fila gera carga extra no banco (aceitável no volume do projeto). Na Vercel, tarefas reagendadas só rodam no próximo disparo (novo pedido ou `POST /admin/jobs/process`). Notificações chegam ao frontend por polling a cada 20 s, não em tempo real.

## Alternativas consideradas

- **BullMQ + Redis:** fila robusta, mas exige um worker contínuo, que a Vercel não oferece, e um serviço a mais.
- **Gerar notificações dentro da requisição:** simples, mas acopla a latência e as falhas do checkout às notificações.
- **Fire-and-forget sem persistência:** perde a tarefa se a instância morrer.

## Verificação

`npm test` cobre a montagem das notificações (uma por artesão, só com as peças e o subtotal dele). `npm run verify:cache-async` cria um pedido e confirma que a notificação chega e que a tarefa fica `done`. Uma tarefa forçada a falhar foi reagendada com backoff e terminou em `failed` após esgotar as tentativas.
