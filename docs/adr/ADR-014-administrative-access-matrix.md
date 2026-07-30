# ADR-014 — Matriz de acesso administrativo

## Status

Aceita.

## Contexto

Autenticação identifica o usuário, mas não autoriza ações na loja. Toda operação
administrativa precisa ser limitada pelo vínculo ativo em `store_admins`, pelo papel e
pelo `store_id` da linha.

## Decisão

A matriz inicial será:

| Recurso                           | viewer          | editor          | manager         | owner              |
| --------------------------------- | --------------- | --------------- | --------------- | ------------------ |
| Identidade, catálogo e operação   | leitura         | leitura         | leitura         | leitura            |
| Catálogo                          | —               | escrita         | escrita         | escrita            |
| Configurações, horários e entrega | —               | —               | escrita         | escrita            |
| Identidade da loja                | —               | —               | —               | escrita controlada |
| Membros administrativos           | próprio vínculo | próprio vínculo | próprio vínculo | gestão             |

Escrita inclui inserção, atualização e exclusão somente quando a operação fizer sentido
para a entidade. Criação e exclusão de lojas não serão operações diretas de cliente.
Timezone, moeda e `catalog_version` também não serão atualizáveis pelo painel.

Privilégios de coluna impedirão alteração de IDs, ownership e timestamps quando esses
campos não fizerem parte da operação. RLS verificará tanto a linha existente (`using`)
quanto o estado resultante (`with check`).

Um vínculo `owner` ativo não poderá ser rebaixado, desativado ou excluído diretamente.
Transferência e remoção de proprietário exigirão futuramente uma função transacional que
garanta a permanência de ao menos um owner ativo.

`store_settings.updated_by` e `store_admins.created_by` serão preenchidos pelo banco a
partir de `auth.uid()` quando houver sessão autenticada, evitando autoria arbitrária
enviada pelo cliente.

## Consequências

- autenticação sem vínculo ativo não concede acesso administrativo;
- uma pessoa poderá acessar somente lojas onde possui vínculo ativo;
- `viewer` nunca obterá escrita por esconder ou exibir controles no frontend;
- ownership não poderá ser transferido pela alteração de uma foreign key;
- operações de alto impacto continuarão reservadas a contratos confiáveis.
