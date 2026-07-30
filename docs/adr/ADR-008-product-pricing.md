# ADR-008 — Precificação de produtos e variantes

## Status

Aceita.

## Contexto

O catálogo precisa representar tanto produtos simples, com um único preço, quanto
produtos vendidos em tamanhos ou apresentações diferentes. Regras que dependem da
existência de registros em outra tabela não devem ser implementadas como `check`
constraints.

## Decisão

Todos os valores monetários do catálogo serão armazenados como inteiros na menor unidade
da moeda da loja. Para BRL, os valores serão armazenados em centavos.

Um produto sem variantes ativas utilizará `products.base_price_cents`, que deverá estar
preenchido antes da publicação. Um produto com variantes ativas utilizará o
`product_variants.price_cents` de cada opção vendável; nesse caso, o preço base será
opcional e não substituirá o preço da variante selecionada.

`compare_at_price_cents` será opcional e, quando informado, deverá ser maior que
`price_cents`. Ele representa um preço anterior ou de referência exibido junto ao preço
atual, não um segundo preço cobrado.

Um produto poderá ter no máximo uma variante simultaneamente ativa e marcada como
padrão. A integridade dessa regra será garantida por índice único parcial.

A validação de que um produto publicável possui preço base ou ao menos uma variante
ativa com preço será implementada no futuro contrato transacional de publicação e
coberta por testes de banco.

## Consequências

- não serão utilizados tipos de ponto flutuante para dinheiro;
- produtos simples não precisarão de uma variante artificial;
- produtos com tamanhos ou apresentações terão preços independentes;
- a publicação inválida será bloqueada no ponto de mutação, sem triggers genéricos ou
  constraints que consultem outras tabelas;
- alterações de preço deverão incrementar `catalog_version` quando o versionamento do
  catálogo for implementado.
