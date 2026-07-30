# ADR-012 — Contrato público do catálogo

## Status

Aceita.

## Contexto

O frontend público não deve conhecer a estrutura interna do banco nem executar uma
sequência de consultas para montar o cardápio. O contrato precisa ser estável,
cacheável, seguro para acesso anônimo e independente das políticas administrativas.

## Decisão

`public.get_public_catalog(store_slug)` será a única leitura agregada inicial do
cardápio. Ela retornará um documento `jsonb` com `contract_version = 1` e
`catalog_version`.

O documento conterá somente:

- identidade pública da loja;
- configurações necessárias ao consumidor;
- horários regulares ativos;
- zonas de entrega ativas;
- categorias ativas;
- produtos com status `active`;
- variantes, grupos e opções ativos;
- regras efetivas de seleção dos modificadores.

Coleções sempre serão arrays, inclusive quando vazias, e terão ordenação determinística
por `sort_order` e identificador. Campos administrativos, timestamps internos,
`updated_by`, vínculos de administradores e nomes legais não serão expostos.

A função será `security definer`, terá `search_path = ''`, não utilizará SQL dinâmico e
consultará todas as tabelas com nomes totalmente qualificados. `anon` e `authenticated`
receberão somente permissão de execução da assinatura específica.

Uma loja inexistente ou inativa retornará `null`. Slugs não serão transformados pela
função; a aplicação deverá fornecer o identificador normalizado.

O payload versionado não conterá `is_open_now`. Esse estado muda com o relógio sem
alterar `catalog_version`, portanto não é seguro mantê-lo em um documento com cache
duradouro. O cálculo será centralizado posteriormente em um contrato de disponibilidade
com política de cache curta, sempre usando `stores.timezone`.

## Consequências

- o frontend carregará o catálogo em uma única chamada;
- o schema interno poderá evoluir sem alterar imediatamente o consumidor;
- o cache poderá usar `contract_version`, `store.slug` e `catalog_version`;
- alterações no formato exigirão revisão deste ADR e nova versão de contrato;
- disponibilidade em tempo real terá ciclo de cache separado do catálogo estrutural.
