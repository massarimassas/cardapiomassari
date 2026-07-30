# ADR-011 — Zonas e regras comerciais de entrega

## Status

Aceita.

## Contexto

Taxa, pedido mínimo e prazo de entrega podem variar por região. Essas regras comerciais
não devem ficar presas a campos únicos em `store_settings`, nem ser misturadas
prematuramente com uma tecnologia específica de geolocalização.

## Decisão

`delivery_zones` representará uma região comercial oferecida pela loja. Cada zona terá
identidade pública estável, taxa, prazo estimado, ativação e ordenação.

O mínimo global do pedido continuará em `store_settings.minimum_order_cents`. Uma zona
poderá informar `minimum_order_cents_override`; quando o valor for nulo, herdará o
mínimo global. Zero será um override explícito e nunca significará herança.

Todas as quantias serão armazenadas em centavos. O prazo será armazenado como intervalo
mínimo e máximo em minutos, e ambos deverão ser informados ou omitidos juntos.

No P0, a zona será selecionada explicitamente no fluxo do pedido. A estratégia para
descobrir automaticamente uma zona a partir do endereço será uma camada separada. CEP,
raio, polígonos, distância por rota ou um provedor externo poderão ser adicionados sem
alterar as regras comerciais da zona.

`store_settings.delivery_enabled` continuará sendo o interruptor global. Uma zona ativa
não habilita entrega quando esse interruptor estiver desligado.

## Consequências

- uma loja poderá manter taxas, mínimos e prazos diferentes por região;
- o mínimo global não será duplicado obrigatoriamente em todas as zonas;
- zero e herança terão significados distintos;
- o banco não armazenará geometria sem um caso de uso e uma estratégia de consulta;
- futuras integrações de endereço serão desacopladas da precificação da entrega.
