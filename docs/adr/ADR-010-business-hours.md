# ADR-010 — Horários regulares de funcionamento

## Status

Aceita.

## Contexto

A loja precisa representar horários semanais, incluindo mais de um período no mesmo dia
e operações que encerram após a meia-noite. Esses horários devem ser avaliados de forma
consistente com o timezone definido em `stores`.

## Decisão

`business_hours` armazenará somente períodos regulares de abertura. A ausência de um
período ativo para determinado dia significa que a loja está fechada nesse dia.

Os dias utilizarão a numeração ISO 8601:

- `1`: segunda-feira;
- `2`: terça-feira;
- `3`: quarta-feira;
- `4`: quinta-feira;
- `5`: sexta-feira;
- `6`: sábado;
- `7`: domingo.

`opens_at` e `closes_at` serão horários locais sem timezone. Sua interpretação sempre
usará `stores.timezone`.

Mais de um período poderá existir no mesmo dia, permitindo intervalos como almoço e
jantar. `closes_next_day` indicará que o encerramento ocorre no dia seguinte. Quando
for falso, `closes_at` deverá ser posterior a `opens_at`; quando verdadeiro,
`closes_at` deverá ser menor ou igual a `opens_at`. Horários iguais com
`closes_next_day = true` representam funcionamento por 24 horas.

`store_settings.operation_mode` continuará controlando o comportamento operacional:

- `schedule`: utiliza os horários regulares;
- `open`: força a loja aberta;
- `closed`: força a loja fechada.

Conflitos e sobreposições entre períodos dependem de outras linhas e serão bloqueados
no futuro contrato transacional de manutenção dos horários. Exceções de calendário,
feriados e fechamentos extraordinários terão uma estrutura própria quando houver caso
de uso concreto.

## Consequências

- o banco representa múltiplos turnos e funcionamento após a meia-noite;
- horários permanecem independentes do timezone da sessão ou do cliente;
- dias fechados não exigem registros artificiais;
- mudanças de timezone exigem revisão consciente dos horários existentes;
- exceções futuras não serão misturadas ao calendário semanal regular.
