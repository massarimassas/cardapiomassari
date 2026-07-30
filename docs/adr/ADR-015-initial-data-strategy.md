# ADR-015 — Estratégia dos dados iniciais

## Status

Aceita.

## Contexto

O primeiro catálogo persistido precisa reproduzir os dados públicos já utilizados pela
Massari sem introduzir credenciais, usuários artificiais ou dependência do frontend
legado.

## Decisão

A Migration 019 carregará a loja `massari`, suas configurações públicas, horários,
zonas comerciais, categorias, produtos, variantes e adicionais existentes em
`outputs/data`.

O telefone comercial e o endereço já publicados no cardápio serão tratados como dados
operacionais públicos. Nenhum usuário de `auth.users`, perfil, senha, token ou vínculo
administrativo será criado.

Os registros usarão UUIDs fixos documentados na própria migration e inserções
`on conflict do nothing`. Reexecutar o conteúdo não duplicará registros nem substituirá
alterações feitas posteriormente por administradores.

Imagens não receberão paths artificiais. `image_path` permanecerá nulo até que os
arquivos sejam enviados ao bucket `catalog-media` pelo fluxo autorizado.

Ao final, a migration executará `get_public_catalog('massari')` e falhará se o contrato
não retornar duas categorias e dez produtos. Um script de rollback separado removerá
somente os UUIDs pertencentes ao seed, em ordem inversa às dependências.

## Consequências

- ambientes novos terão um catálogo funcional sem depender do frontend;
- dados administrativos e credenciais continuarão fora do histórico;
- o seed não sobrescreverá ajustes operacionais existentes;
- imagens precisarão de uma etapa de upload posterior;
- rollback será deliberado e falhará com segurança se dados posteriores ainda
  dependerem dos registros iniciais.
