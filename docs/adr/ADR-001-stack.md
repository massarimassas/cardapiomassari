# ADR-001 — Stack da aplicação

## Status

Aceita.

## Decisão

A aplicação web utilizará React, TypeScript estrito e Vite. O backend gerenciado será
Supabase, com PostgreSQL como fonte oficial de dados, RLS para autorização e Edge
Functions somente quando uma operação não puder ser resolvida com segurança pelo banco
e pelo cliente autenticado.

## Consequências

- o frontend não será a autoridade para integridade ou autorização;
- CRUD simples utilizará Supabase Client e RLS;
- dependências adicionais exigirão necessidade concreta;
- o painel administrativo será carregado separadamente do cardápio público.
