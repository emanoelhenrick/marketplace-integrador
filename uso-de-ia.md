# Declaração de uso de IA

> **Projeto Integrador Origem · Manoa — Marketplace da economia criativa e do artesanato de Pernambuco**  
> Disciplina: Desenvolvimento Web · 2026.2

## 1. Declaração geral

A equipe utilizou ferramentas de Inteligência Artificial durante o desenvolvimento do Projeto Integrador?

- [x] Sim
- [ ] Não

A equipe utilizou ferramentas de Inteligência Artificial como apoio à pesquisa técnica, análise dos requisitos da Avaliação 2, revisão e depuração de código, integração entre frontend e backend, ajustes de tipagem TypeScript, configuração do ambiente de desenvolvimento, testes de integração e resolução de problemas relacionados ao deploy.

O ChatGPT foi utilizado principalmente como apoio técnico durante a integração do módulo de recomendação já desenvolvido pela equipe, auxiliando na conexão do frontend com a API do backend e na validação do funcionamento do serviço em ambiente local e de produção.

O Claude foi utilizado exclusivamente como ferramenta de apoio à depuração e identificação de erros durante o desenvolvimento.

As sugestões fornecidas pelas ferramentas foram analisadas pela integrante responsável, adaptadas à arquitetura existente e verificadas por meio de testes antes de sua incorporação ao projeto.

## 2. Ferramentas utilizadas

| Ferramenta | Finalidade de uso | Integrantes que utilizaram |
|---|---|---|
| ChatGPT | Análise de requisitos, revisão de código, integração de serviços, ajustes de TypeScript, testes e apoio ao deploy | Rayssa Santana |
| Claude | Apoio pontual à depuração, investigação de problemas e identificação de erros no código | Rayssa Santana |
| Gemini | Geração de dados fictícios para validação dos resultados esperados | Raiele Leite |
| Claude | Criação e ajuste de hooks para gerenciamento de estado e lógica reutilizável | Raiele Leite |
| Gemini | Identificação, análise e apoio na correção de bugs no código | Raiele Leite |
| Gemini | Estruturação da documentação de ADR, simulação de cenários de refatoração de código (não refatorado) e interpretação dos requisitos e critérios de avaliação do projeto de IA Aplicada  | Jennifer Zeferino |
| Claude | Code review de services e análise de consultas e acesso ao banco de dados via Prisma  | Emanoel Henrick |

## 3. Registro dos principais usos

| Data | Ferramenta | Uso realizado | Parte do projeto impactada | Resultado incorporado? | Revisão feita pela equipe |
|---|---|---|---|---|---|
| 21/09/2026 | Gemini | Geração de massa de dados fictícios (mock data) para simulação e validação dos resultados esperados do sistema | Módulo de testes e validação dos resultados esperados | Sim | Os dados gerados foram conferidos pela integrante para garantir consistência de formato e adequação aos cenários de teste antes da execução |
| 03/10/2026 | Claude | Estruturação de hooks customizados e refatoração de dependências para evitar re-renderizações desnecessárias e efeitos colaterais | Frontend, hooks e gerenciamento de estado | Sim | O comportamento dos hooks e o ciclo de vida dos componentes foram verificados pela integrante em ambiente local antes do merge |
| 10/10/2026 | Gemini | Análise de mensagens de erro, depuração de código e sugestão de ajustes para resolução de falhas de execução | Código-fonte e correção de bugs | Sim | As correções sugeridas foram testadas e validadas pela integrante em ambiente de desenvolvimento antes da integração final |
| 10/11/2026 | Gemini | Estruturação do formato dos documentos de decisão arquitetural (ADRs) e simulação dos impactos de uma possível refatoração na lógica de negócio | Documentação arquitetural (ADRs) e análise de refatoração do código | Parcialmente | A estrutura dos ADRs foi revisada e adotada na documentação; após analisar a simulação, a equipe decidiu manter a lógica atual sem refatorar |
| 14/11/2026 | Gemini | Interpretação e detalhamento das instruções, entregáveis e critérios técnicos exigidos para a avaliação | Planejamento da entrega, roteiro de apresentação e checklist de requisitos | Sim | Os pontos levantados foram conferidos com o enunciado oficial da avaliação para orientar a entrega final |
| 15/11/2026 | ChatGPT | Análise do projeto em comparação com os requisitos da Avaliação 2, identificando funcionalidades existentes e pendências de integração | Projeto inteiro, diagnóstico técnico | Parcialmente | A equipe utilizou a análise como referência para definir as atividades necessárias e conferir os recursos já implementados |
| 20/11/2026 | ChatGPT | Apoio à integração do frontend com o endpoint GET /recommendations, substituindo a utilização exclusiva do fallback local pela consulta à API do backend | Frontend, services e consumo de API | Sim | A integrante aplicou as alterações e verificou o funcionamento das requisições no navegador e no backend |
| 02/12/2026 | ChatGPT | Ajustes nos tipos TypeScript para reconhecer a estratégia content_based_tfidf e os metadados retornados pelo serviço de recomendação | Frontend, tipagem TypeScript | Sim | A alteração foi revisada e validada com o comando npx tsc --noEmit |
| 02/12/2026 | Claude | Revisão de código (code review) de alguns services do backend, analisando boas práticas, tratamento de erros e otimização nas consultas de acesso ao Prisma | Backend, camada de services e acesso ao banco de dados (Prisma) | Parcialmente | O integrante avaliou os apontamentos sugeridos, aplicou alguns ajustes que considerou pertinentes nos services e testou as operações no banco de dados |
| 02/12/2026 | ChatGPT | Ajuste da interface de recomendações para identificar corretamente as recomendações baseadas em conteúdo, mantendo o fallback local | Frontend, componente de recomendações | Sim | A equipe conferiu a exibição dos produtos e os textos apresentados na interface |
| 02/12/2026 | Claude | Apoio à depuração e identificação de erros encontrados durante o desenvolvimento | Código-fonte e ambiente de desenvolvimento | Parcialmente | As mensagens de erro e sugestões foram analisadas antes de qualquer correção ser aplicada |


## 4. Prompts ou descrições relevantes

### Uso 1: análise dos requisitos da Avaliação 2

**Prompt ou descrição:**

> Analise o projeto existente no repositório e compare suas funcionalidades com os requisitos da Avaliação 2 e da entrega final. Identifique o que está parcialmente implementado e o que ainda precisa ser corrigido, evitando refazer funcionalidades existentes.

**Como a resposta foi utilizada:**

> A resposta foi utilizada como referência para avaliar a situação do projeto e identificar a necessidade de conectar o módulo de recomendação já desenvolvido ao frontend. A equipe também utilizou o diagnóstico para organizar as próximas etapas de validação.

### Uso 2: integração do módulo de recomendação ao frontend

**Prompt ou descrição:**

> Analise os arquivos existentes do frontend e do backend e ajude a integrar o serviço de recomendação à aplicação. O frontend deve consumir o endpoint GET /recommendations do backend, utilizar os tipos correspondentes à resposta do serviço e apresentar corretamente a estratégia content_based_tfidf, preservando o fallback local caso a API esteja indisponível.

**Como a resposta foi utilizada:**

> Foram realizadas alterações nos arquivos endpoints.ts, recommendationService.ts, recommendation.ts e recommendations-section.tsx. A equipe aplicou as alterações, preservou o hook de recomendações e o mecanismo de fallback existente e realizou testes para verificar a comunicação entre frontend, backend e serviço de recomendação.

### Uso 3: testes e validação da integração

**Prompt ou descrição:**

> Oriente os testes necessários para verificar se o serviço de recomendação está funcionando localmente e se o frontend está realmente consumindo os resultados do algoritmo, sem utilizar apenas o fallback local.

**Como a resposta foi utilizada:**

> Foram executados testes de compilação TypeScript, verificação de saúde do serviço, chamadas HTTP pelo terminal e análise da aba Network do navegador. A resposta retornou a estratégia content_based_tfidf, produtos recomendados e metadados do processamento, confirmando a integração local.

### Uso 4: publicação e integração em produção

**Prompt ou descrição:**

> Auxilie na publicação do serviço independente de recomendação e na investigação de erros encontrados na comunicação entre o backend hospedado e o serviço publicado. Oriente como verificar os endpoints e configurar a URL do serviço no ambiente de produção.

**Como a resposta foi utilizada:**

> A equipe publicou o recommendation-service no Render, verificou o endpoint /health e testou o endpoint POST /recommendations. Posteriormente, foi configurada a variável RECOMMENDATION_SERVICE_URL no backend hospedado na Vercel. Após o novo deploy, a requisição GET /recommendations passou a retornar HTTP 200 e a estratégia content_based_tfidf em produção.

### Uso 5: depuração com Claude

**Descrição da solicitação:**

> Utilizamos o Claude como apoio pontual para investigar erros, interpretar mensagens de falha e identificar possíveis causas de problemas encontrados durante o desenvolvimento.

**Como a resposta foi utilizada:**

> As respostas foram utilizadas como referência para a investigação dos problemas. As sugestões foram avaliadas antes da aplicação de qualquer correção.

## 5. Partes do projeto que tiveram apoio de IA

- [x] Entendimento do problema
- [x] Pesquisa técnica
- [ ] Prototipação de telas
- [x] Estruturação do frontend
- [ ] Componentização
- [x] Tipagem TypeScript
- [x] Consumo de API
- [X] Fake API
- [x] Backend
- [x] Banco de dados
- [ ] Autenticação
- [ ] Carrinho
- [ ] Pedidos
- [x] Recomendação
- [ ] Processamento assíncrono
- [ ] Cache
- [x] Testes
- [ ] Documentação
- [x] Deploy
- [x] Correção de bugs
- [x] Outro: configuração do ambiente local, integração entre serviços e validação da aplicação publicada.

**Observação:** o algoritmo de recomendação baseado em TF-IDF, similaridade de cosseno e processamento com Workers já fazia parte do projeto desenvolvido pela equipe. O apoio da IA nessa funcionalidade foi direcionado à integração do serviço existente ao frontend e à validação de seu funcionamento, não à criação do algoritmo original.

## 6. Validação humana

A equipe declara que:

- [x] Todo código gerado ou sugerido por IA foi revisado antes de ser incorporado.
- [x] O código incorporado foi testado antes da entrega.
- [x] A equipe compreende as partes implementadas com apoio de IA.
- [x] A equipe está apta a explicar tecnicamente as decisões tomadas.
- [x] Nenhuma parte relevante foi incorporada sem análise, adaptação ou validação.
- [x] As limitações, erros ou sugestões inadequadas da IA foram avaliadas pela equipe.

## 7. Limitações e problemas encontrados

- Durante a análise da infraestrutura, inicialmente houve uma hipótese incorreta sobre a hospedagem do backend. A conferência dos headers da requisição permitiu identificar que o backend estava publicado na Vercel, corrigindo o diagnóstico.
- Foi sugerida uma alteração no código de inicialização do serviço de recomendação para adequá-lo à variável PORT do Render. Entretanto, a equipe realizou a publicação com o código existente e confirmou que os endpoints /health e /recommendations estavam respondendo corretamente. A alteração sugerida não foi necessária naquele momento.
- Na primeira validação da aplicação publicada, o endpoint GET /recommendations retornou HTTP 500. Após a configuração da variável RECOMMENDATION_SERVICE_URL no ambiente de produção e o novo deploy, a requisição passou a retornar HTTP 200 e a estratégia content_based_tfidf.
- O ambiente gratuito do Render apresenta suspensão automática após períodos de inatividade, podendo aumentar o tempo de resposta quando uma nova requisição chega. Essa limitação foi identificada durante a configuração e considerada na avaliação da integração em produção.

## 8. Responsabilidade da equipe

A equipe declara que todo conteúdo entregue no projeto foi revisado, compreendido e validado pelos integrantes.

A equipe reconhece que o uso de Inteligência Artificial não substitui a responsabilidade técnica sobre o projeto e que todos os integrantes devem ser capazes de explicar as funcionalidades, decisões técnicas, código, integrações e documentação entregues.
