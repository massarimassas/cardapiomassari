# Testes do banco

Os testes SQL serão adicionados junto das migrations de domínio.

A matriz mínima de autorização deverá cobrir:

| Papel            | Acesso                   |
| ---------------- | ------------------------ |
| `anon`           | Somente catálogo público |
| usuário sem loja | Negado                   |
| `viewer`         | Leitura administrativa   |
| `editor`         | Catálogo                 |
| `manager`        | Catálogo e operação      |
| `owner`          | Administração completa   |

Os testes ficam em `supabase/tests/database` e são executados com:

```bash
supabase test db
```

Cada arquivo utiliza transação e `rollback`, sem persistir os dados de teste.
