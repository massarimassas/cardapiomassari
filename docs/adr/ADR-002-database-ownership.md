# ADR-002 — Ownership dos dados

## Status

Aceita.

## Decisão

`stores` será a raiz de ownership. Entidades de catálogo, operação, administração e
telemetria possuirão `store_id` explícito. O modelo começa com uma loja, mas não impedirá
novas unidades no futuro.

## Consequências

- relacionamentos críticos devem impedir referências entre lojas;
- políticas RLS sempre considerarão o vínculo com a loja;
- não será criado um motor multitenant genérico;
- `catalog_version` pertencerá a `stores`.
