# Plano técnico da fundação Massari

Status: planejamento somente  
Referência analisada: Sistema Gestão CEU  
Escopo: arquitetura, banco, autenticação, segurança, desempenho e evolução  
Fora de escopo: implementação, migrations reais, alterações no Supabase e deploy

## Princípios da solução

1. Manter a experiência pública extremamente rápida e sem login.
2. Colocar autenticação e autorização somente no painel administrativo.
3. Tratar o Supabase como fonte oficial de dados, não o navegador.
4. Manter regras críticas no banco ou em funções confiáveis.
5. Começar como operação de uma única loja, mas usar `store_id` para permitir novas unidades sem reconstruir o modelo.
6. Evitar a complexidade multitenant e o motor de autorização do Gestão CEU.
7. Versionar toda mudança de banco, política, função e Storage.
8. Separar catálogo, operação, administração e telemetria.
9. Não persistir dados pessoais ou pedidos sem uma finalidade operacional definida.
10. Usar recursos simples do PostgreSQL antes de adicionar serviços ou bibliotecas.

---

## Checkpoint 1 — Estrutura geral do Gestão CEU

### Organização observada

O frontend está organizado em:

- `src/pages`: telas e composição de jornadas;
- `src/components`: componentes de layout e autorização;
- `src/context`: contexto organizacional e operacional;
- `src/hooks`: acesso reutilizável a contexto, permissões e consultas;
- `src/lib/queries`: configuração declarativa de consultas;
- `src/lib/services`: fronteira entre UI e Supabase;
- `src/lib/authorization`: regras e contratos de autorização;
- `src/lib/contracts`: contratos de dados;
- `src/store`: estado global;
- `scripts`: verificações, segurança e testes de integração;
- `docs`: decisões arquiteturais, auditorias, implantação e planos.

### Bibliotecas relevantes

- React 19 e React DOM;
- TypeScript;
- Vite;
- Supabase JS;
- TanStack React Query;
- Zustand;
- React Router;
- Tailwind CSS, `clsx` e `tailwind-merge`;
- Lucide React;
- date-fns;
- Motion;
- Recharts;
- bibliotecas de PDF, imagem, ZIP e exportação.

### Convenções positivas

- separação entre tela, hook, query, service e banco;
- regras sensíveis no backend;
- migrations cronológicas e com nome descritivo;
- documentação de decisões;
- testes SQL e verificações automatizadas;
- políticas RLS versionadas;
- funções transacionais para operações com múltiplas escritas;
- índices criados conforme os padrões reais de consulta;
- rollbacks seletivos para mudanças operacionais de risco;
- CI com checagem de tipos e segurança.

### Organização do Supabase

O diretório contém:

- `config.toml`;
- `migrations/`;
- `functions/<responsabilidade>/index.ts`;
- `tests/`;
- `rollbacks/`;
- `snippets/`;
- `seed.example.sql`.

As migrations evoluem de fundação e segurança para operações, desempenho, integridade, autorização e fechamento de superfícies legadas. As Edge Functions são separadas por caso de uso, principalmente administração de usuários, alteração de senha e fronteiras privadas de leitura/autorização.

### O que não deve ser repetido

- incluir `.env`, `.git`, `node_modules`, logs e arquivos temporários em um pacote;
- manter scripts corretivos descartáveis na raiz;
- misturar dependências de servidor e frontend sem necessidade;
- criar infraestrutura de autorização mais complexa que o domínio exige;
- manter configurações temporárias do Supabase sob versionamento.

Resultado do checkpoint: a qualidade arquitetural do Gestão CEU deve ser reaproveitada como disciplina de separação, versionamento, segurança e testes — não como cópia de sua complexidade.

---

## Checkpoint 2 — Modelagem do Gestão CEU

### Padrões reutilizáveis

- chaves primárias UUID;
- `created_at` e `updated_at` consistentes;
- foreign keys explícitas;
- índices para foreign keys e filtros frequentes;
- índices compostos seguindo a ordem das consultas;
- índices parciais para estados ativos;
- unicidade condicional para invariantes de negócio;
- `check constraints` para estados, valores e intervalos;
- RLS habilitada por padrão;
- autenticação separada do perfil da aplicação;
- helpers de autorização reutilizáveis;
- auditoria de ações administrativas;
- operações atômicas encapsuladas em funções;
- Storage com ownership e políticas explícitas;
- remoção de acesso direto quando uma fronteira RPC é necessária;
- migrations pequenas, aditivas e rastreáveis;
- testes de isolamento, integridade e regressão;
- rollback documentado para mudanças de risco.

### Exclusivo do domínio igreja

- organizações, unidades e árvore hierárquica;
- membros, pessoas, vínculos e papéis ministeriais;
- departamentos, grupos e professores;
- recepção de visitantes;
- acompanhamento pastoral;
- programas, recorrência e sessões operacionais;
- autorização por escopo organizacional;
- catálogo de operações e aliases de permissão;
- shadow runtime e controlador de cutover;
- sincronização de modelos legados;
- extensões e estruturas voltadas a árvore organizacional.

### Padrões a descartar no Massari

- multitenancy completo;
- árvore organizacional;
- motor declarativo de autorização;
- execução em shadow;
- aliases e backfills de permissões;
- duplicidade entre modelos antigos e novos;
- catálogo genérico de pessoas;
- RPCs privadas para simples leitura pública;
- agendamento no banco sem caso concreto;
- triggers para regras que podem ser constraints simples;
- abstrações introduzidas antes de existirem dois usos reais.

Resultado do checkpoint: o Massari deve herdar a segurança e a disciplina do CEU, mas trabalhar com um domínio pequeno, explícito e orientado a catálogo/operação.

---

## Checkpoint 3 — Projeto atual do Cardápio

### Telas existentes

1. Cardápio público.
2. Painel administrativo.

### Funcionalidades públicas

- catálogo por categoria;
- produto com foto, descrição e preço;
- pizza com tamanhos;
- adicionais;
- carrinho;
- alteração de quantidade;
- upsell;
- nome, endereço, pagamento e observações;
- cálculo de distância e taxa;
- cobertura de entrega;
- horário e estado da loja;
- fechamento pelo WhatsApp;
- carrinho compacto em dispositivos móveis.

### Funcionalidades administrativas

- modo automático, aberto ou fechado;
- raio e taxas de entrega;
- texto e bairros de cobertura;
- horários por dia;
- inclusão, duplicação e exclusão de produto;
- alteração de nome, descrição, categoria, preços e foto;
- pausar e ocultar produto;
- reordenar catálogo;
- métricas locais;
- exportação, importação e restauração local.

### Regras de negócio atuais

- cliente não precisa de conta;
- o checkout oficial ocorre no WhatsApp;
- a loja pode seguir o horário ou um override manual;
- produtos ocultos não aparecem;
- produtos pausados não devem ser comprados;
- tamanhos e adicionais alteram o preço;
- entrega depende da distância e do limite configurado;
- alterações do painel atualmente valem somente naquele navegador;
- imagens administrativas atualmente podem virar dados locais, o que não é adequado para produção.

### Entidades conceituais

Necessárias no MVP:

- loja;
- configurações da loja;
- horários;
- faixas/regras de entrega;
- categorias;
- produtos;
- variantes;
- grupos de modificadores;
- opções de modificadores;
- vínculos entre produto e modificadores;
- mídias;
- usuários administrativos;
- eventos de uso não pessoais.

Futuras:

- pedidos;
- itens de pedido;
- clientes;
- endereços;
- cupons;
- pagamentos;
- avaliações;
- campanhas;
- integrações com atendimento e logística.

Resultado do checkpoint: o banco inicial deve resolver persistência e autonomia administrativa sem transformar o cardápio em e-commerce antes da hora.

---

## Checkpoint 4 — Banco ideal

### Decisão de arquitetura

Usar um modelo preparado para mais de uma loja, mas não um sistema multitenant genérico. A tabela `stores` será o ownership raiz. Toda entidade administrativa ou de catálogo pertencente à operação terá `store_id`.

O catálogo público poderá ser lido anonimamente apenas quando a loja e os registros estiverem publicados/ativos. Escritas serão exclusivas para usuários autenticados associados à loja.

### Entidades do MVP

#### `stores`

Responsabilidade: identidade e estado principal da loja.

Campos documentais:

- `id` UUID;
- `slug` texto único;
- `name`;
- `legal_name` opcional;
- `whatsapp_number`;
- `timezone`, inicialmente `America/Sao_Paulo`;
- `currency`, inicialmente `BRL`;
- `status`: `active`, `inactive`;
- `created_at`;
- `updated_at`.

Ownership: raiz.

#### `store_settings`

Responsabilidade: configurações operacionais mutáveis.

Campos:

- `store_id`, chave primária e foreign key;
- `operation_mode`: `schedule`, `open`, `closed`;
- `closed_message`;
- `minimum_order_amount`;
- `pickup_enabled`;
- `delivery_enabled`;
- `coverage_intro`;
- `address_text`;
- coordenadas da origem, preferencialmente `latitude` e `longitude`;
- `catalog_version`;
- `updated_at`;
- `updated_by`.

Ownership: `store_id`.

#### `business_hours`

Responsabilidade: horários semanais.

Campos:

- `id`;
- `store_id`;
- `weekday`, 0 a 6;
- `opens_at`;
- `closes_at`;
- `is_closed`;
- `sort_order`;
- timestamps.

Permitir mais de um intervalo por dia, mesmo que o painel inicial mostre apenas um. Isso evita reconstrução futura para intervalo de almoço ou operação após meia-noite.

#### `delivery_zones`

Responsabilidade: regras de entrega.

Campos:

- `id`;
- `store_id`;
- `name`;
- `method`: inicialmente `distance`;
- `min_distance_km`;
- `max_distance_km`;
- `fee`;
- `minimum_order_amount` opcional;
- `is_active`;
- `sort_order`;
- timestamps.

O modelo por faixas substitui os campos fixos “taxa perto/taxa longe” e permite novas faixas sem alterar schema.

#### `categories`

Campos:

- `id`;
- `store_id`;
- `slug`;
- `name`;
- `description` opcional;
- `is_active`;
- `sort_order`;
- timestamps.

Unicidade: `(store_id, slug)`.

#### `products`

Campos:

- `id`;
- `store_id`;
- `category_id`;
- `slug`;
- `name`;
- `description`;
- `image_path`;
- `status`: `draft`, `active`, `paused`, `hidden`, `archived`;
- `is_featured`;
- `sort_order`;
- timestamps;
- `created_by`;
- `updated_by`.

O produto não deve ter múltiplas colunas de preço por tamanho.

#### `product_variants`

Responsabilidade: tamanhos e opções vendáveis.

Campos:

- `id`;
- `store_id`;
- `product_id`;
- `code`;
- `name`;
- `description` opcional;
- `price`;
- `compare_at_price` opcional;
- `is_default`;
- `is_active`;
- `sort_order`;
- timestamps.

Exemplos: Brotinho 18 cm, Família 35 cm, unidade, lata 350 ml.

#### `modifier_groups`

Responsabilidade: regras de seleção de adicionais.

Campos:

- `id`;
- `store_id`;
- `name`;
- `selection_type`: `single`, `multiple`;
- `min_selections`;
- `max_selections`;
- `is_active`;
- `sort_order`;
- timestamps.

#### `modifier_options`

Campos:

- `id`;
- `store_id`;
- `modifier_group_id`;
- `name`;
- `price_delta`;
- `is_active`;
- `sort_order`;
- timestamps.

#### `product_modifier_groups`

Responsabilidade: vincular produtos aos grupos aplicáveis.

Campos:

- `product_id`;
- `modifier_group_id`;
- `sort_order`;
- overrides opcionais de mínimo e máximo.

Chave primária composta: `(product_id, modifier_group_id)`.

#### `store_admins`

Responsabilidade: associar `auth.users` à loja.

Campos:

- `store_id`;
- `user_id`;
- `role`: `owner`, `manager`, `editor`, `viewer`;
- `status`: `active`, `invited`, `disabled`;
- `created_at`;
- `created_by`.

Chave única: `(store_id, user_id)`.

No MVP, `owner` e `manager` podem administrar configurações e usuários; `editor` administra catálogo; `viewer` só consulta painel e métricas.

#### `catalog_events`

Responsabilidade: métricas sem identificação pessoal.

Campos:

- `id` UUID;
- `store_id`;
- `event_name`: `menu_view`, `product_view`, `add_to_cart`, `checkout_whatsapp`;
- `product_id` opcional;
- `variant_id` opcional;
- `session_id` anônimo e rotativo;
- `occurred_at`;
- `metadata` JSONB limitado.

Não armazenar nome, endereço, telefone, mensagem do pedido ou IP bruto.

#### `admin_audit_logs`

Responsabilidade: registrar alterações sensíveis.

Campos:

- `id`;
- `store_id`;
- `actor_user_id`;
- `action`;
- `entity_type`;
- `entity_id`;
- `before_data` JSONB opcional;
- `after_data` JSONB opcional;
- `created_at`.

Retenção e volume devem ser monitorados. Para imagens e textos grandes, registrar somente campos relevantes.

### Entidades futuras de pedido

Só introduzir quando houver acompanhamento de pedido fora do WhatsApp:

- `customers`;
- `customer_addresses`;
- `orders`;
- `order_items`;
- `order_item_modifiers`;
- `payments`;
- `coupons`;
- `coupon_redemptions`;
- `order_status_history`.

Preços, nomes e descrições devem ser copiados para snapshots do pedido. Um pedido histórico nunca pode depender do preço atual do catálogo.

### Relacionamentos principais

```text
stores
├── store_settings
├── store_admins
├── business_hours
├── delivery_zones
├── categories
│   └── products
│       ├── product_variants
│       └── product_modifier_groups ── modifier_groups
│                                      └── modifier_options
├── catalog_events
└── admin_audit_logs
```

### Constraints

- valores monetários em `numeric(12,2)`, nunca ponto flutuante;
- preços e taxas maiores ou iguais a zero;
- `min_distance_km >= 0`;
- `max_distance_km > min_distance_km`;
- faixas de distância não devem se sobrepor para a mesma loja;
- `weekday between 0 and 6`;
- horário aberto exige início e fim;
- `min_selections >= 0`;
- `max_selections >= min_selections`;
- no máximo uma variante padrão ativa por produto;
- slugs não vazios e normalizados;
- telefone armazenado em formato E.164;
- foreign keys com política de deleção explícita;
- catálogo histórico deve ser arquivado, não apagado;
- `store_id` do filho deve ser coerente com o `store_id` do pai.

Para evitar incoerência entre lojas, preferir foreign keys compostas contendo `store_id` nos relacionamentos críticos, ou validação transacional centralizada quando a chave simples for mantida.

### Índices

MVP:

- `stores(slug)` unique;
- `store_admins(user_id, status)`;
- `store_admins(store_id, status, role)`;
- `business_hours(store_id, weekday, sort_order)`;
- `delivery_zones(store_id, is_active, sort_order)`;
- `categories(store_id, slug)` unique;
- `categories(store_id, is_active, sort_order)`;
- `products(store_id, slug)` unique;
- `products(store_id, category_id, status, sort_order)`;
- índice parcial de produtos públicos onde `status = 'active'`;
- `product_variants(product_id, is_active, sort_order)`;
- unique parcial para a variante padrão ativa;
- `modifier_groups(store_id, is_active, sort_order)`;
- `modifier_options(modifier_group_id, is_active, sort_order)`;
- `product_modifier_groups(product_id, sort_order)`;
- `catalog_events(store_id, occurred_at desc)`;
- `catalog_events(store_id, event_name, occurred_at desc)`;
- `admin_audit_logs(store_id, created_at desc)`;
- `admin_audit_logs(store_id, entity_type, entity_id, created_at desc)`.

Não criar índice para toda coluna. Validar consultas com `EXPLAIN (ANALYZE, BUFFERS)` antes de adicionar índices adicionais.

### RLS

Funções auxiliares:

- verificar se o usuário é administrador ativo da loja;
- verificar se possui um dos papéis aceitos;
- resolver lojas às quais o usuário tem acesso.

Políticas públicas:

- `stores`: leitura apenas de loja ativa;
- `store_settings`: leitura pública do subconjunto operacional necessário;
- horários e zonas: leitura pública somente da loja ativa;
- categorias: leitura de registros ativos;
- produtos: leitura somente de `active`;
- variantes, grupos e opções: leitura somente quando ativos e vinculados a produto público.

Políticas administrativas:

- `viewer`: `select` administrativo;
- `editor`: CRUD de catálogo e mídia;
- `manager`: catálogo e configurações operacionais;
- `owner`: acesso completo e gestão de administradores.

Telemetria:

- cliente anônimo não recebe acesso direto de escrita em `catalog_events`;
- eventos entram por função controlada, com allowlist, limitação de payload e rate limit;
- auditoria é somente leitura para owner/manager e escrita exclusiva por função/trigger confiável.

### Autenticação

- Supabase Auth somente para equipe;
- acesso público sem sessão obrigatória;
- convite administrativo por e-mail;
- desabilitar cadastro público;
- exigir e-mail confirmado;
- owner com MFA obrigatório assim que operacionalmente viável;
- sessão do painel protegida por rota;
- verificação de papel sempre no banco, nunca apenas na interface;
- service role somente em ambiente de servidor/Edge Function;
- chave anônima permitida no frontend;
- segredo nunca em JavaScript público;
- recuperação de senha com redirect allowlist;
- proteção contra enumeração e tentativas excessivas.

### Storage

Bucket `catalog-media`:

- leitura pública ou signed URL conforme a estratégia de cache;
- escrita somente por editor, manager ou owner da loja;
- caminho: `<store_id>/products/<product_id>/<arquivo>`;
- limite de tamanho;
- allowlist de MIME;
- nomes aleatórios;
- normalização e geração de WebP/AVIF;
- remoção de metadados;
- miniaturas para o cardápio;
- política de órfãos e limpeza segura.

### Futuras Edge Functions

1. `admin-invite`: convidar administrador e criar vínculo com a loja.
2. `catalog-media-process`: validar e otimizar imagens.
3. `catalog-event-ingest`: receber eventos anônimos com rate limit.
4. `whatsapp-checkout`: opcional; validar carrinho, calcular total e gerar payload confiável.
5. `delivery-quote`: opcional; geocodificar e calcular taxa sem expor chave de terceiros.
6. `order-create`: somente quando pedidos forem persistidos.
7. `payment-webhook`: somente com integração de pagamento.
8. `whatsapp-webhook`: somente com API oficial e necessidade de acompanhar conversas/status.

Resultado do checkpoint: o banco proposto é pequeno o bastante para o MVP, mas elimina os limites atuais de `localStorage` e evita futuras reformas em catálogo, adicionais, múltiplas faixas de entrega e múltiplas lojas.

---

## Checkpoint 5 — Plano completo de implementação

### Fase 0 — Baseline e governança

Antes do banco:

1. definir ambientes local, homologação e produção;
2. remover segredos e arquivos temporários do versionamento;
3. criar `.env.example` sem valores reais;
4. definir convenção de migrations `YYYYMMDDHHMM_descricao.sql`;
5. definir checklist de revisão e rollback;
6. documentar backup e restauração;
7. manter migrations imutáveis após aplicação compartilhada;
8. estabelecer geração de tipos do Supabase;
9. adicionar CI para tipos, build e testes;
10. adotar ADRs curtos para decisões irreversíveis.

### Ordem proposta das migrations

Cada item abaixo deve virar uma migration independente no momento da implementação.

1. `extensions_and_common_helpers`
   - apenas extensões realmente utilizadas;
   - função comum de `updated_at`;
   - tipos/enums, ou checks equivalentes.

2. `stores_foundation`
   - `stores`;
   - `store_settings`;
   - constraints e índices básicos.

3. `store_admins_and_auth`
   - `store_admins`;
   - helpers de autorização;
   - bloqueio de cadastro público documentado na configuração Auth.

4. `catalog_categories`
   - `categories`;
   - slugs, ordem e publicação.

5. `catalog_products`
   - `products`;
   - status, imagem e ordenação.

6. `catalog_product_variants`
   - `product_variants`;
   - preços e variante padrão.

7. `catalog_modifiers`
   - `modifier_groups`;
   - `modifier_options`;
   - `product_modifier_groups`.

8. `store_operations`
   - `business_hours`;
   - `delivery_zones`;
   - constraints de horário e distância.

9. `catalog_storage`
   - bucket;
   - políticas de leitura/escrita;
   - limites documentados.

10. `public_catalog_rls`
    - RLS pública de leitura;
    - nenhuma escrita anônima.

11. `admin_catalog_rls`
    - RLS administrativa por papel;
    - testes de isolamento.

12. `admin_audit`
    - `admin_audit_logs`;
    - triggers/funções apenas para mudanças relevantes.

13. `catalog_events`
    - tabela de telemetria;
    - retenção;
    - acesso somente pela função de ingestão.

14. `initial_seed`
    - loja Massari;
    - configurações;
    - horários;
    - categorias;
    - produtos;
    - variantes;
    - adicionais;
    - sem credenciais ou dados pessoais.

15. `performance_review`
    - somente índices comprovados por consultas reais;
    - remoção de redundâncias;
    - validação dos planos.

Migrations futuras de pedidos devem formar um pacote separado e só começar quando o produto abandonar o fechamento puramente via WhatsApp.

### Ordem proposta das Edge Functions

1. `admin-invite`;
2. `catalog-media-process`;
3. `catalog-event-ingest`;
4. `delivery-quote`, se houver provedor externo;
5. `whatsapp-checkout`, se for necessária validação server-side;
6. funções de pedido;
7. webhooks de pagamento;
8. webhooks de WhatsApp.

Cada função deve ter:

- autenticação explícita;
- validação de entrada com schema;
- CORS restrito;
- timeout;
- idempotência quando houver escrita;
- log estruturado sem segredos;
- correlation ID;
- tratamento uniforme de erros;
- rate limit;
- testes;
- segredos gerenciados no ambiente, nunca no repositório.

### Evolução do frontend

Estrutura sugerida:

```text
src/
├── app/
│   ├── router/
│   └── providers/
├── components/
│   ├── ui/
│   └── layout/
├── features/
│   ├── catalog/
│   ├── cart/
│   ├── checkout/
│   ├── delivery/
│   ├── store-status/
│   ├── admin-catalog/
│   └── admin-settings/
├── lib/
│   ├── supabase/
│   ├── queries/
│   ├── validation/
│   └── formatting/
├── pages/
├── types/
└── main.tsx
```

Bibliotecas recomendadas:

- React + TypeScript + Vite;
- React Router;
- Supabase JS;
- TanStack Query para estado remoto;
- Zod para validação;
- React Hook Form no painel;
- dnd-kit para ordenação acessível;
- date-fns para datas/horários;
- Lucide para ícones;
- Vitest e Testing Library;
- Playwright para jornadas críticas;
- Sentry ou alternativa apenas quando houver operação real.

Não adicionar Zustand inicialmente. O carrinho pode usar reducer/contexto com persistência local; TanStack Query cuida do estado remoto. Adicionar store global somente se a complexidade justificar.

### Painel administrativo

Ordem:

1. login e recuperação de senha;
2. shell protegido;
3. estado da loja e horários;
4. categorias e produtos;
5. variantes e preços;
6. adicionais;
7. upload/processamento de imagens;
8. zonas de entrega;
9. preview de alterações;
10. auditoria;
11. métricas.

Melhorias essenciais:

- autosave não deve ser padrão para preços;
- alterações críticas usam “Salvar” e confirmação clara;
- ordenar usa atualização em lote;
- formulário deve trabalhar com validação de domínio;
- exclusão lógica/arquivamento para catálogo;
- preview publicado versus rascunho;
- feedback de conflito quando dois administradores editarem o mesmo registro;
- `updated_at` ou versão para controle otimista.

### Cache e desempenho

- cardápio público com query única ou view/RPC de projeção enxuta;
- evitar N+1 ao carregar variantes e adicionais;
- TanStack Query com `staleTime` apropriado;
- `catalog_version` para invalidação previsível;
- imagens responsivas, WebP/AVIF, lazy loading e dimensões explícitas;
- fontes com preload somente quando necessário;
- bundle por rota, separando painel do cardápio;
- painel carregado sob demanda;
- CDN para mídia;
- paginação apenas quando o catálogo exigir;
- observabilidade de Core Web Vitals;
- metas: LCP inferior a 2,5 s em rede móvel, CLS próximo de zero e interação rápida.

### Segurança

- RLS testada para `anon`, usuário sem vínculo, viewer, editor, manager e owner;
- nenhum segredo no frontend;
- service role somente em funções;
- validação de preço no servidor se o pedido passar a ser persistido;
- sanitize/escape em conteúdo administrativo;
- allowlist de uploads;
- proteção contra abuso na telemetria;
- CSP e headers de segurança;
- dependências auditadas;
- backups testados;
- logs sem dados pessoais;
- retenção mínima de dados;
- conformidade com LGPD por minimização e finalidade.

### Testes

- unitários: dinheiro, horário, estado da loja, distância, taxa, carrinho;
- integração: catálogo público e mutações administrativas;
- SQL: constraints, RLS, ownership e unicidade;
- E2E: abrir cardápio, montar pizza, adicional, entrega, WhatsApp;
- E2E admin: login, editar produto, pausar, reordenar, publicar;
- teste de isolamento entre duas lojas, mesmo que a segunda seja fixture;
- teste de migração do catálogo atual;
- teste de restauração de backup.

### Observabilidade

- erros do frontend;
- falhas de Edge Functions;
- latência das consultas;
- tamanho e tempo das imagens;
- eventos de conversão anônimos;
- alertas para falhas de checkout, mídia e autenticação;
- dashboard com métricas úteis, não apenas contadores;
- auditoria administrativa separada de analytics.

### Escalabilidade

Curto prazo:

- uma loja;
- catálogo público;
- painel pequeno;
- checkout no WhatsApp.

Médio prazo:

- múltiplas lojas usando `store_id`;
- catálogo por loja;
- domínio/slug por loja;
- integrações de entrega;
- pedidos persistidos;
- cupons e campanhas.

Longo prazo:

- API oficial do WhatsApp;
- pagamento;
- cozinha/status;
- impressão;
- estoque simples;
- fidelidade;
- BI.

Não antecipar microserviços, filas ou cache externo. PostgreSQL, Supabase Storage, CDN e Edge Functions cobrem o estágio esperado.

### Futuras integrações

- geocodificação e cálculo de rota;
- WhatsApp Business Cloud API;
- gateway de pagamento;
- Google Business/Analytics, com consentimento quando aplicável;
- impressora ou KDS;
- logística;
- emissão fiscal;
- CRM/fidelidade.

Cada integração deve entrar atrás de uma interface própria e nunca espalhar credenciais ou formatos do fornecedor pela UI.

### Critérios de conclusão por fase

Uma fase só avança quando:

- migration aplica do zero;
- rollback/recuperação está documentado;
- tipos estão atualizados;
- RLS tem testes;
- build passa;
- jornada E2E relevante passa;
- homologação foi validada;
- não há segredo no repositório;
- documentação reflete o estado real.

### Priorização final

**P0 — Fundação**

- projeto React/TypeScript;
- Supabase local e ambientes;
- stores, admins, catálogo e RLS;
- migração dos dados locais;
- autenticação do painel.

**P1 — Operação**

- horários;
- estado da loja;
- entrega por faixas;
- Storage;
- edição completa do catálogo;
- auditoria.

**P2 — Qualidade e conversão**

- imagens otimizadas;
- telemetria anônima;
- upsell orientado por dados;
- acessibilidade;
- desempenho;
- preview/rascunho.

**P3 — Transacional**

- pedido persistido;
- cliente;
- status;
- pagamento;
- integrações e webhooks.

Resultado final: a fundação recomendada preserva a simplicidade comercial do Massari, adota a maturidade de migrations, RLS, ownership, testes e documentação do Gestão CEU e evita transportar a complexidade específica de um sistema eclesiástico para um cardápio digital.
