# ADR-007 — Governança da identidade da loja

## Status

Aceita.

## Contexto

`stores` é a raiz de ownership do domínio. Alguns de seus campos afetam URLs,
interpretação temporal, valores monetários e cache público. Alterações nesses campos
precisam ser deliberadas e previsíveis.

## Decisão

### Status

O estado estrutural da loja possui somente:

- `active`;
- `inactive`.

Novos estados não serão criados preventivamente. Modos operacionais temporários, como
abertura ou fechamento manual, pertencem a `store_settings.operation_mode` e não ao
status estrutural da loja.

### Slug

A aplicação é responsável por gerar o slug. O banco é a autoridade de validação e
unicidade.

O slug:

- usa somente letras ASCII minúsculas, números e hífens;
- não começa nem termina com hífen;
- não permite hífens consecutivos;
- possui entre 3 e 63 caracteres;
- é único globalmente.

Não haverá trigger de normalização. Entradas fora do contrato serão rejeitadas em vez de
silenciosamente transformadas.

Alterar um slug público poderá quebrar URLs, favoritos e integrações. Quando essa
operação existir, deverá ser restrita e acompanhada por uma estratégia de redirecionamento.

### Timezone

O escopo inicial suporta somente `America/Sao_Paulo`. Aumentar a lista de timezones
suportadas exige migration.

Uma timezone não será alterada diretamente em produção sem análise de impacto sobre:

- horários de funcionamento;
- eventos e agendamentos;
- analytics;
- auditoria;
- integrações externas.

### Moeda

O escopo inicial suporta somente `BRL`. A coluna existe para deixar explícita a moeda
da loja e permitir evolução futura para múltiplas lojas sem reconstruir o modelo.

Suportar uma nova moeda exige migration e revisão de formatação, arredondamento,
pagamentos e relatórios.

### Versão do catálogo

`catalog_version` é monotônica:

- nunca deve diminuir;
- não deve ser definida arbitrariamente pelo frontend;
- será incrementada apenas quando dados públicos relevantes mudarem;
- auditoria, administradores e dados internos não alteram a versão.

Uma migration futura criará `private.bump_catalog_version(store_id)` e centralizará o
incremento. Até essa função e suas triggers existirem, nenhuma role da aplicação terá
permissão para atualizar diretamente `stores.catalog_version`.

A versão é um token de invalidação, não uma contagem de publicações. Uma operação em
lote poderá incrementá-la mais de uma vez, mas ela nunca diminuirá. Triggers ignorarão
alterações em entidades inativas quando o estado de publicação puder ser determinado
na própria linha. Associações e outras mudanças cuja visibilidade dependa de mais de
uma tabela poderão invalidar o catálogo conservadoramente.

`private.bump_catalog_version(store_id)` e suas funções de trigger não serão concedidas
às roles cliente. As futuras permissões administrativas também não concederão
atualização direta da coluna `catalog_version`.

### Modo de operação

No P0, `store_settings.operation_mode` será atualizado por operações administrativas
protegidas por RLS.

Fica registrado para P1/P2 avaliar `private.set_operation_mode(...)` quando a mudança
também precisar produzir auditoria, incremento de `catalog_version`, invalidação de
cache ou eventos. A função não será criada antes dessa necessidade existir.

## Consequências

- `stores` permanece pequena e estável;
- estado estrutural não se mistura com estado operacional;
- URLs, horários, moedas e cache têm governança explícita;
- mudanças de alto impacto exigem evolução versionada do banco.
