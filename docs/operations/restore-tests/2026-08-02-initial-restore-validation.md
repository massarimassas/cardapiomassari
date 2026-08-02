# Primeiro teste real de backup e restauração — 2026-08-02

## 1. Objetivo

Comprovar que um backup lógico real do projeto Massari pode ser restaurado em um
projeto Supabase Free isolado, sem alterar produção, e medir o RTO observado até a
conclusão das validações técnicas.

## 2. Escopo e segurança

- origem: projeto de produção **Cardápio Massari**;
- destino: projeto isolado **Massari Restore Validation**;
- região do destino: East US (Ohio), igual à origem;
- frontend público: permaneceu apontado para produção;
- Pull Request #3: não foi alterada;
- credenciais: fornecidas apenas pela área de transferência e não gravadas nos arquivos
  de backup ou neste relatório;
- projeto temporário: mantido como possível ambiente de homologação, sem promoção para
  produção.

## 3. Geração validada

Diretório local ignorado pelo Git:

```text
work/backup-validation/20260802-133510/
```

| Arquivo      |  Tamanho | SHA-256                                                            |
| ------------ | -------: | ------------------------------------------------------------------ |
| `roles.sql`  |    370 B | `168A95A9C745AF5ED4679751F90419AC9DC434240A213B03E32A06D5664C2308` |
| `schema.sql` | 72.102 B | `4DC0802302781063BD5281FF9212391DEEFE3B54835FF0252E0CA1404D08CB96` |
| `data.sql`   | 23.144 B | `19F10C5737333BF87A2FD0A8B1F03DAA7227E796F1D7DC79E03A45BA334B4F63` |

O primeiro transporte de `data.sql` foi interrompido por `SSL SYSCALL EOF` durante a
leitura de `public.products`. Uma única repetição da etapa de dados terminou com
sucesso em 38,83 segundos. Papéis e schema já estavam íntegros e não foram repetidos.

O bucket `catalog-media` existia, era público e possuía zero objetos. Portanto, não
havia bytes de Storage a baixar neste ciclo; bucket, propriedades e políticas foram
preservados pelo banco.

## 4. Restauração executada

Ordem utilizada:

```text
roles.sql → schema.sql → data.sql → reconstrução do histórico de migrations
```

Resultados:

- `schema.sql`: restaurado sem erro;
- `data.sql`: restaurado sem erro;
- `roles.sql`: timeouts de `anon`, `authenticated` e `authenticator` aplicados;
- grant de `log_min_messages`: recusado por ser operação sobre papel gerenciado, mas o
  privilégio equivalente já existia no destino e foi validado;
- histórico: 19 versões reconstruídas a partir das migrations do repositório, com
  última versão `202607290019`;
- nenhum seed foi executado após a restauração.

## 5. Lacunas encontradas e correções

### 5.1 Histórico de migrations

O dump padrão não incluiu `supabase_migrations.schema_migrations`. O histórico foi
reconstruído com `supabase migration repair` usando as 19 migrations versionadas. O
procedimento principal passou a exigir essa etapa antes de futuros deploys.

### 5.2 Privilégios automáticos do projeto novo

O destino foi criado inicialmente com **Automatically expose new tables** habilitado.
Isso concedeu `SELECT` a `anon` durante a criação das tabelas, embora a origem revogue
esse acesso. O RLS evitou exposição de linhas, mas o ACL não era fiel.

A correção no ambiente isolado reaplicou a fronteira pública da migration 017 e
restaurou os grants administrativos diretamente do `schema.sql`. A validação final
confirmou:

- `anon` sem `SELECT` direto em `public.products`;
- `anon` com execução apenas da RPC pública;
- `authenticated` com grants administrativos, mas sem linhas quando não possui vínculo
  com loja;
- 12 de 12 tabelas do domínio com RLS habilitada;
- 27 policies públicas presentes.

Para novas restaurações, a opção de exposição automática deve ser desabilitada antes de
aplicar o schema.

## 6. Evidências funcionais

| Verificação                         | Resultado          |
| ----------------------------------- | ------------------ |
| Migrations                          | 19/19              |
| Última migration                    | `202607290019`     |
| Loja `massari`                      | 1                  |
| `catalog_version`                   | 52                 |
| Categorias                          | 2                  |
| Produtos                            | 10                 |
| Variantes                           | 16                 |
| Grupos de modificadores             | 1                  |
| Opções de modificadores             | 4                  |
| Vínculos produto/grupo              | 8                  |
| Horários                            | 6                  |
| Zonas de entrega                    | 2                  |
| RPC `get_public_catalog('massari')` | válida             |
| `contract_version`                  | 1                  |
| RLS                                 | 12/12 tabelas      |
| Policies                            | 27                 |
| Bucket `catalog-media`              | presente e público |
| Objetos no Storage                  | 0                  |
| pgTAP Admin RLS                     | 17/17              |

O contrato público retornou a loja `massari`, `contract_version = 1` e
`catalog_version = 52` sob o papel `anon`.

## 7. RTO observado

- início: `2026-08-02T16:46:17.070Z`;
- fim da validação técnica: `2026-08-02T16:56:43.552Z`;
- RTO observado: **10 minutos e 26 segundos**;
- objetivo definido: **4 horas**;
- resultado: objetivo de RTO atendido com margem.

O RPO corresponde ao instante do backup produzido no mesmo teste. Como o sistema ainda
não persiste pedidos, o objetivo inicial de 24 horas permanece adequado.

## 8. Pendências para aprovação integral da Sprint 3B.5

- [x] backup real produzido;
- [x] checksums registrados;
- [x] restauração isolada executada;
- [x] schema, dados, RPC, RLS e Storage validados;
- [x] pgTAP 17/17;
- [x] RTO registrado;
- [x] procedimento atualizado com as lacunas encontradas;
- [x] rotacionar a senha do projeto temporário antes de reutilizá-lo;
- [ ] empacotar e criptografar a geração;
- [ ] copiar o pacote para destino off-site aprovado e conferir checksum;
- [ ] revisar e mesclar a Pull Request #3.

## 9. Conclusão

O mecanismo de restauração foi **tecnicamente aprovado**, com RTO muito inferior ao
objetivo. A Sprint 3B.5 permanece operacionalmente aberta até concluir custódia off-site,
e governança da Pull Request #3. A credencial temporária foi rotacionada após o teste e
validada por uma nova conexão de leitura à RPC restaurada.
