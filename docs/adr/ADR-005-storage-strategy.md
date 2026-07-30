# ADR-005 — Estratégia de Storage

## Status

Aceita.

## Decisão

Imagens públicas do catálogo ficarão no bucket público `catalog-media`, organizado por
loja e produto. A leitura ocorrerá pela URL pública ou CDN; escrita será limitada a
administradores com permissão de catálogo.

O caminho seguirá:

```text
<store_id>/products/<product_id>/<uuid-v4>.<extensão>
```

Serão aceitos arquivos AVIF, WebP, JPEG e PNG de até 5 MiB. SVG e formatos animados não
serão aceitos no P0. `owner`, `manager` e `editor` poderão escrever; `viewer` não terá
permissão de upload, alteração ou exclusão.

Objetos serão imutáveis: uma nova imagem receberá um novo nome aleatório. Upload com
sobrescrita não fará parte do fluxo normal. Isso simplifica cache e evita que uma CDN
sirva conteúdo antigo para o mesmo caminho.

As tabelas do catálogo armazenarão somente o caminho do objeto no Storage, nunca uma
URL pública ou assinada. A aplicação resolverá a URL de entrega, mantendo o banco
independente do bucket, CDN ou estratégia de acesso utilizada.

## Consequências

- arquivos terão limite de tamanho e allowlist de MIME;
- nomes serão aleatórios;
- imagens serão normalizadas para formatos adequados à web;
- leitura pública não concederá permissão para listar objetos;
- validação real do conteúdo e normalização serão feitas por processamento confiável
  antes da publicação quando essa integração for implementada;
- mudanças de domínio, CDN ou política de assinatura não exigirão alteração dos
  registros do catálogo;
- buckets serão declarados no `supabase/config.toml`, conforme o fluxo local do
  Supabase, e policies permanecerão versionadas em migration.
