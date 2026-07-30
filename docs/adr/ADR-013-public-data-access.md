# ADR-013 — Fronteira de acesso público

## Status

Aceita.

## Contexto

O schema `public` é exposto pela Data API, mas suas tabelas são detalhes internos do
domínio. Tornar o cardápio público não significa conceder leitura direta das tabelas.

## Decisão

`anon` não terá privilégios diretos sobre nenhuma tabela do domínio. A role receberá
somente `usage` no schema `public` e `execute` na assinatura explicitamente aprovada
`public.get_public_catalog(text)`.

`authenticated` também permanecerá sem acesso direto nesta etapa. Seus privilégios de
tabela serão definidos posteriormente pelas policies administrativas.

Todas as tabelas continuarão com RLS habilitada e sem policies públicas permissivas.
Não serão criadas policies `using (false)`, pois ausência de policy permissiva já
implementa negação por padrão e evita uma falsa impressão de proteção adicional.

Privilégios padrão de novas tabelas, sequências e funções criadas no schema `public`
serão revogados para `anon`, `authenticated` e, no caso de funções, `public`. Toda nova
RPC exigirá concessão explícita e revisão individual.

`service_role` é uma role confiável utilizada somente em servidores e Edge Functions.
Ela receberá explicitamente privilégios sobre tabelas, sequências e funções, pois
bypassar RLS não substitui os privilégios SQL necessários. A chave dessa role nunca
será enviada ao frontend.

O privilégio `create` do schema `public` será removido de `public`. As migrations
continuarão sendo executadas pelo proprietário autorizado.

O bucket `catalog-media` é uma fronteira separada: arquivos podem ser obtidos por URL
pública, mas metadados não podem ser listados e operações de escrita continuam
protegidas pelas policies do Storage.

## Consequências

- o frontend público não poderá montar consultas arbitrárias sobre o domínio;
- alterações internas de tabelas não se tornam automaticamente alterações de API;
- a RPC pública permanece a única leitura anônima do catálogo;
- novos objetos nascem fechados e precisam de autorização explícita;
- operações confiáveis com `service_role` continuam funcionais sem enfraquecer clientes;
- a RLS administrativa poderá ser projetada sem criar dependência pública nas tabelas.
