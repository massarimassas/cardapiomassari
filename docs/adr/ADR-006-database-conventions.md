# ADR-006 — Convenções do banco de dados

## Status

Aceita.

## Contexto

Convenções explícitas evitam divergências entre migrations e tornam o histórico do
banco mais fácil de revisar. Datas, triggers e schemas internos precisam seguir um
padrão único desde a fundação.

## Decisão

### Timestamps

- `created_at` e `updated_at` usarão `timestamptz`;
- ambos serão `not null`;
- o valor inicial será `statement_timestamp()`;
- `updated_at` será mantido por `private.set_updated_at()`;
- não misturaremos `now()`, `transaction_timestamp()` ou `clock_timestamp()` nas
  colunas de auditoria comuns;
- exceções exigirão justificativa na própria migration ou um ADR específico.

`statement_timestamp()` foi escolhido porque representa o início da instrução SQL
responsável pela alteração. Isso produz um valor consistente para todas as linhas
afetadas pela mesma instrução.

### Triggers de atualização

Triggers que utilizam `private.set_updated_at()` seguirão o padrão:

```text
trg_<tabela>_set_updated_at
```

O helper deve ser usado somente como trigger `before update` e somente em tabelas que
possuam uma coluna `updated_at timestamptz not null`.

Exemplo:

```sql
create trigger trg_products_set_updated_at
before update on public.products
for each row
execute function private.set_updated_at();
```

### Separação de schemas

O schema `private` conterá somente:

- helpers internos;
- funções de trigger;
- validações internas;
- funções que não fazem parte da API pública.

Contratos RPC intencionalmente expostos serão colocados em schema exposto pela Data API
e terão permissões, `search_path` e comportamento de segurança revisados individualmente.

### Foreign keys

Toda foreign key declarará explicitamente sua política de exclusão:

- `on delete cascade`;
- `on delete restrict`;
- `on delete set null`;
- `on delete no action`.

Não dependeremos do comportamento implícito do PostgreSQL.

Entidades técnicas que acompanham o ciclo de vida de sua identidade, como `profiles`,
podem utilizar `cascade`. Entidades de negócio, como lojas, categorias, produtos e
pedidos, terão a política decidida caso a caso e não utilizarão cascata
indiscriminadamente.

## Consequências

- migrations futuras devem obedecer essas convenções;
- o nome de cada trigger indicará tabela e responsabilidade;
- funções internas não serão expostas acidentalmente pela Data API;
- timestamps terão semântica previsível em todo o sistema.
- relacionamentos não terão comportamento de exclusão ambíguo.
