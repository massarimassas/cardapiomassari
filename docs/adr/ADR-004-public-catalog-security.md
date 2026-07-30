# ADR-004 — Segurança do catálogo público

## Status

Aceita.

## Decisão

O consumidor anônimo terá somente leitura do catálogo publicado de lojas ativas. O
contrato principal será `get_public_catalog(store_slug)`, sem exposição de campos
administrativos.

## Consequências

- nenhuma escrita anônima direta;
- o contrato público será testado com o papel `anon`;
- consultas internas poderão evoluir sem quebrar o frontend;
- `SECURITY DEFINER` será usado somente se RLS não puder atender o contrato com segurança.
