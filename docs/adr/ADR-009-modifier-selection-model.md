# ADR-009 — Modelo de seleção de modificadores

## Status

Aceita.

## Contexto

Adicionais precisam ser reutilizáveis entre produtos sem duplicar grupos ou opções. O
modelo também deve representar grupos opcionais, obrigatórios e de múltipla escolha sem
manter campos redundantes que possam divergir.

## Decisão

`modifier_groups` define o conjunto reutilizável e suas regras de seleção.
`modifier_options` define as escolhas e seus acréscimos de preço. A associação dos
grupos aos produtos será responsabilidade de `product_modifier_groups`.

A obrigatoriedade será derivada de `min_selections`:

- `min_selections = 0`: grupo opcional;
- `min_selections > 0`: grupo obrigatório.

Não haverá uma coluna `is_required`, pois ela duplicaria a mesma regra e poderia entrar
em conflito com a seleção mínima.

`max_selections` será positivo e sempre maior ou igual a `min_selections`. A quantidade
de opções ativas suficiente para atender esses limites será validada no futuro contrato
transacional de publicação, pois depende de registros de outra tabela.

O vínculo `product_modifier_groups` poderá definir `min_selections_override` e
`max_selections_override`. Um valor nulo herdará a regra do grupo; um valor informado
será específico daquele produto. A coerência do limite efetivo, combinando overrides e
valores herdados, será validada pelo contrato de publicação.

O valor de uma opção será armazenado em `price_delta_cents`. No P0, acréscimos serão
sempre não negativos. Descontos e fórmulas de preço não serão antecipados.

Grupos e opções serão desativados por `is_active` em vez de removidos durante a operação
normal.

## Consequências

- o mesmo grupo poderá ser associado a vários produtos;
- regras de obrigatoriedade não terão duas fontes de verdade;
- produtos poderão especializar limites sem duplicar grupos e opções;
- preços continuarão usando inteiros na menor unidade monetária;
- grupos e opções inválidos não serão publicados pelo futuro contrato de catálogo;
- regras promocionais mais complexas exigirão uma decisão arquitetural própria.
