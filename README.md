# Massari

Fundação técnica do cardápio digital Massari.

## Estado

O projeto está na etapa P0. Esta entrega contém somente:

- estrutura inicial;
- configurações de desenvolvimento;
- documentação arquitetural;
- configuração local do Supabase;
- primeira migration de infraestrutura.

Ainda não existem componentes, páginas, tabelas de negócio, políticas RLS, Storage,
seeds ou Edge Functions.

## Estrutura

```text
apps/web/       Aplicação web
docs/           Decisões e documentação arquitetural
supabase/       Banco, migrations e testes
outputs/        Protótipo anterior e planejamento
```

## Requisitos

- Node.js 22 ou superior;
- npm;
- Docker Desktop;
- Supabase CLI.

## Validação esperada

Após instalar as dependências e iniciar o Supabase local:

```text
npm run format:check
npm run typecheck
supabase db reset
```

O reset local será o critério de validação das migrations. Nunca executar migrations
diretamente em produção sem passagem pelo ambiente local e homologação.
