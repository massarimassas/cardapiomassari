# Estratégia de backup e restauração — Massari

## 1. Objetivo e escopo

Este documento define como preservar e recuperar os dados e as configurações essenciais
do Massari usando recursos compatíveis com o MVP e com planos gratuitos. O objetivo não
é apenas produzir arquivos de backup, mas provar periodicamente que eles podem restaurar
o serviço.

A estratégia cobre:

- banco PostgreSQL do Supabase: roles, schema e dados;
- objetos do Supabase Storage, quando existirem;
- configurações operacionais necessárias para reconstruir os serviços;
- documentação, migrations e código versionados;
- retenção, segurança, verificação e teste de restauração.

Este documento não executa nem automatiza backups. Credenciais, destinos e agenda devem
ser materializados somente após aprovação operacional.

## 2. Objetivos de recuperação

Para o MVP atual, que não persiste pedidos:

| Objetivo | Valor inicial | Significado                                               |
| -------- | ------------- | --------------------------------------------------------- |
| **RPO**  | 24 horas      | Perda máxima aceitável de alterações publicadas no banco  |
| **RTO**  | 4 horas       | Tempo-alvo para reconstruir e validar o serviço essencial |

Esses valores devem ser reavaliados imediatamente quando pedidos, pagamentos, auditoria
administrativa ou outros dados transacionais passarem a ser persistidos. Nessa evolução,
RPO de 24 horas provavelmente deixa de ser aceitável.

O RTO começa quando o incidente de perda é confirmado e termina após restauração,
validação do catálogo, smoke test e confirmação do monitor externo.

## 3. Princípios

- **3-2-1 simplificado:** três cópias, em pelo menos dois meios, com uma cópia fora do
  equipamento e do fornecedor principal.
- **Backup não é restauração:** um arquivo só é confiável depois de testado.
- **Storage é separado:** dump do banco inclui metadados, mas não os objetos armazenados.
- **Segredos ficam separados:** arquivos de backup não contêm chaves em texto claro.
- **Imutabilidade operacional:** um backup concluído não é editado nem substituído.
- **Restauração isolada primeiro:** nunca testar restauração sobre produção.
- **Menor privilégio:** usar credencial temporária e apropriada apenas durante exportação
  ou restauração.
- **Rastreabilidade:** toda execução gera manifesto, checksums e registro de resultado.

## 4. O que deve ser copiado

### 4.1 Banco de dados

Gerar três artefatos lógicos separados por execução:

```text
roles.sql
schema.sql
data.sql
```

Eles preservam, respectivamente:

- roles necessárias à reconstrução;
- schemas, tabelas, views, funções, triggers, índices, constraints, grants e policies;
- dados do banco, incluindo os metadados de Auth e Storage cobertos pelo dump.

As migrations continuam sendo a fonte de verdade para evolução do schema, mas não
substituem o backup dos dados atuais.

### 4.2 Supabase Storage

Copiar separadamente todos os objetos de cada bucket. No estado atual, o bucket relevante
é `catalog-media`.

Para cada objeto, preservar:

- bucket e caminho completo;
- conteúdo binário;
- tipo MIME;
- tamanho;
- checksum local;
- data da exportação.

Se não houver imagens publicadas, registrar no manifesto:

```text
Storage: sem objetos na data do backup
```

Isso é evidência válida; não criar arquivos artificiais somente para preencher o backup.

### 4.3 Configurações críticas

Manter um inventário textual, sem valores secretos, contendo:

#### Supabase

- região e plano;
- versão principal do PostgreSQL;
- nomes dos buckets e propriedades públicas/privadas;
- limites de tipo e tamanho dos arquivos;
- Auth Site URL e Redirect URLs;
- nomes das variáveis necessárias;
- extensões habilitadas;
- Edge Functions implantadas, se passarem a existir;
- configurações que não são recriadas pelas migrations.

#### Cloudflare Pages

- repositório e branch de produção;
- Root Directory, Install Command, Build Command e Output Directory;
- nomes das variáveis de ambiente, sem os valores;
- domínio e DNS;
- headers/CSP versionados;
- comportamento de preview e deploy.

#### GitHub

- repositório oficial;
- proteção da `main`;
- checks obrigatórios;
- bloqueios de force push e exclusão;
- workflows ativos e permissões necessárias.

#### Better Stack

- endereço monitorado;
- intervalo de verificação;
- canal de alerta;
- responsável por receber e confirmar alertas.

Capturas de tela podem complementar o inventário, mas não devem mostrar tokens,
credenciais, chaves, dados pessoais ou identificadores internos desnecessários.

### 4.4 Código e documentação

O GitHub já preserva:

- aplicação React/Vite;
- migrations e testes SQL;
- scripts reproduzíveis;
- headers de segurança;
- ADRs, runbook e processo de release.

Antes de cada release, confirmar que a cópia local não contém mudanças necessárias que
ainda não foram commitadas e que a tag/commit da versão está disponível no remoto.

## 5. O que não faz parte do backup

- `node_modules` e dependências instaladas;
- `dist` e outros artefatos reconstruíveis;
- caches de npm, Vite, Supabase CLI ou navegador;
- `.env` e arquivos contendo segredos;
- logs temporários sem valor de auditoria;
- diretórios locais `.agents`, `.codex`, `.supabase` e `work`;
- previews antigos do Cloudflare;
- cópias redundantes do repositório dentro do pacote de banco;
- carrinho do navegador do cliente;
- pedidos enviados ao WhatsApp, pois o MVP não os persiste.

Dependências devem ser reconstruídas com `npm ci`; o frontend, com `npm run build`; o
schema, preferencialmente pelas migrations ou pelo dump validado conforme o cenário de
recuperação.

## 6. Frequência e gatilhos

### 6.1 Banco

- Executar backup lógico **diariamente enquanto houver alteração de dados em produção**.
- Em dias sem alteração, confirmar e registrar que o último backup continua dentro do
  RPO aprovado.
- Executar backup adicional imediatamente antes de:
  - migration em produção;
  - importação ou alteração em lote;
  - RC1 e Go Live;
  - mudança de plano, região ou projeto;
  - operação destrutiva autorizada.
- Executar novo backup após mudança relevante e depois de validá-la.

### 6.2 Storage

- Copiar objetos diariamente quando houver inclusão, troca ou exclusão de mídia.
- Executar cópia completa antes de operação em lote ou limpeza de órfãos.
- Até existir mídia, registrar a verificação de bucket vazio junto ao backup do banco.

### 6.3 Configurações

- Atualizar o inventário após qualquer mudança em Cloudflare, Supabase, GitHub, Better
  Stack, domínio, DNS, CI ou segurança.
- Revisar o inventário antes de cada RC e a cada três meses.

### 6.4 Teste de restauração

- Executar teste inicial antes da RC1.
- Repetir mensalmente enquanto o processo for manual.
- Repetir após mudança estrutural no banco, Storage ou estratégia de backup.

## 7. Retenção

Aplicar rotação simples de 30 dias:

- **Diários:** manter os últimos 7.
- **Semanais:** manter um por semana por 4 semanas.
- **Pré-release/Go Live:** manter por 90 dias.
- **Backup associado a incidente relevante:** manter junto ao registro do incidente por
  pelo menos 90 dias.

Excluir somente após confirmar que há uma geração mais recente validada e que a rotação
preserva os pontos semanais e de release. A exclusão deve atingir apenas o conjunto
identificado; nunca usar caminhos genéricos ou globs não verificados.

## 8. Destino e segurança

Estratégia inicial recomendada:

1. **Cópia de trabalho:** diretório dedicado em armazenamento local, fora do repositório.
2. **Cópia local secundária:** mídia ou unidade diferente da cópia de trabalho.
3. **Cópia off-site:** Google Drive da operação Massari, após criptografar o pacote.

Regras obrigatórias:

- criptografar o pacote antes de enviá-lo ao Drive usando formato com criptografia forte
  e autenticada;
- guardar a chave/senha em gerenciador de senhas, separada dos arquivos e do Drive;
- restringir acesso à conta operacional e ativar autenticação multifator;
- não usar links públicos ou compartilhamento “qualquer pessoa com o link”;
- não incluir a connection string, senha do banco, service role ou chaves S3 no pacote;
- remover com segurança arquivos temporários não criptografados após validar o pacote;
- registrar quem criou, verificou, transferiu e excluiu cada geração.

Se o destino off-site definitivo mudar, atualizar este documento antes da primeira
execução nesse destino.

## 9. Estrutura e nomenclatura

Cada geração deve ser autocontida:

```text
massari-backup-YYYYMMDD-HHMM-BRT/
├── database/
│   ├── roles.sql
│   ├── schema.sql
│   └── data.sql
├── storage/
│   └── catalog-media/
├── configuration/
│   └── inventory.md
├── manifest.txt
└── checksums.sha256
```

O `manifest.txt` deve informar:

- data/hora e timezone;
- responsável;
- ambiente e finalidade;
- commit publicado;
- `contract_version` e `catalog_version`;
- versão da Supabase CLI e do cliente PostgreSQL;
- contagem e tamanho dos arquivos;
- buckets incluídos ou vazios;
- resultado da verificação;
- geração anterior preservada.

O nome criptografado deve manter apenas data e ambiente, sem project ref ou informação
secreta.

## 10. Procedimento de backup do banco

### 10.1 Pré-condições

1. Confirmar ambiente de origem e janela de execução.
2. Obter a connection string pelo canal seguro. Usar Session Pooler ou conexão direta
   conforme documentação do Supabase; nunca salvá-la no histórico ou no manifesto.
3. Confirmar espaço livre e diretório de destino fora do Git.
4. Registrar versões das ferramentas.
5. Interromper se o ambiente ou a credencial estiverem ambíguos.

### 10.2 Exportação lógica

Executar com placeholders substituídos apenas no ambiente seguro:

```bash
npx supabase db dump --db-url "[CONNECTION_STRING]" -f roles.sql --role-only
npx supabase db dump --db-url "[CONNECTION_STRING]" -f schema.sql
npx supabase db dump --db-url "[CONNECTION_STRING]" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

Preferir fornecer a URL por mecanismo que não a grave no histórico do terminal. Os
nomes acima representam arquivos dentro de `database/`.

### 10.3 Verificação

- [ ] Os três comandos terminaram com código de sucesso.
- [ ] Os três arquivos existem e não estão vazios.
- [ ] O dump não contém a connection string nem chaves conhecidas.
- [ ] O schema contém as tabelas e a RPC esperadas.
- [ ] Os dados contêm a loja publicada esperada.
- [ ] Tamanhos e checksums foram registrados.
- [ ] Nenhum arquivo foi criado dentro do repositório.

Falha em qualquer item invalida a geração; não sobrescrever o backup anterior.

## 11. Procedimento de backup do Storage

O dump do banco preserva metadados de `storage.objects`, mas não os bytes armazenados.

1. Listar buckets e objetos usando Supabase CLI ou cliente S3 compatível autorizado.
2. Confirmar o bucket de origem e o diretório local absoluto de destino.
3. Baixar cada objeto preservando seu caminho relativo.
4. Registrar contagem, tamanho, tipo e checksum.
5. Comparar a listagem remota com os arquivos locais.
6. Registrar explicitamente buckets vazios.
7. Não alterar nem excluir objetos durante a cópia.

Para grande volume, preferir o endpoint S3 compatível com ferramenta como `rclone`; as
credenciais S3 são temporárias, ficam fora do pacote e devem ser revogadas quando não
forem mais necessárias.

## 12. Empacotamento e cópia off-site

1. Concluir banco, Storage, inventário, manifesto e checksums.
2. Verificar checksums antes do empacotamento.
3. Criar arquivo criptografado com nome padronizado.
4. Testar abertura e leitura do manifesto usando a chave armazenada separadamente.
5. Copiar para a unidade local secundária.
6. Enviar o arquivo já criptografado ao Google Drive operacional.
7. Comparar tamanho/checksum do arquivo local e off-site.
8. Remover temporários não criptografados somente após as duas cópias serem validadas.
9. Aplicar a rotação sem remover a última geração restaurada com sucesso.

## 13. Restauração — regras de segurança

- Restaurar primeiro em projeto Supabase isolado e descartável.
- Nunca apontar o frontend público ao ambiente de teste.
- Não restaurar sobre produção como primeiro teste.
- Não executar seed após restaurar dados reais.
- Não misturar arquivos de gerações diferentes.
- Confirmar checksums antes de iniciar.
- Usar versões compatíveis de PostgreSQL/`psql` e Supabase CLI.
- Manter o projeto original intacto até aprovar a recuperação.

## 14. Procedimento de restauração reproduzível

### 14.1 Preparar

1. Abrir registro de restauração e indicar motivo, responsável e geração escolhida.
2. Baixar o pacote criptografado da cópia off-site.
3. Validar checksum do pacote, descriptografar em diretório temporário protegido e
   validar `checksums.sha256`.
4. Conferir manifesto, commit, `catalog_version` e compatibilidade das ferramentas.
5. Criar projeto Supabase vazio e isolado na região aprovada.
6. Aplicar as configurações prévias necessárias indicadas no inventário. Ao criar o
   projeto de recuperação, desabilitar **Automatically expose new tables** antes de
   restaurar o schema; caso contrário, o projeto novo poderá conceder privilégios que
   não existem na origem.
7. Obter a connection string de destino por canal seguro.

### 14.2 Restaurar banco

Seguir a ordem:

```text
roles.sql → schema.sql → data.sql
```

Executar com `psql` compatível, por exemplo:

```bash
psql --dbname="[TARGET_CONNECTION_STRING]" --file=roles.sql
psql --dbname="[TARGET_CONNECTION_STRING]" --file=schema.sql
psql --dbname="[TARGET_CONNECTION_STRING]" --file=data.sql
```

Registrar toda mensagem de erro sem incluir a URL de conexão. Erros de objeto já
existente em schemas gerenciados devem ser analisados, não ignorados genericamente.

O dump lógico padrão não preserva a tabela interna
`supabase_migrations.schema_migrations`. Depois de restaurar e validar o schema, a
equipe deve reconstruir o histórico exclusivamente a partir das migrations versionadas
no mesmo commit do manifesto, usando `supabase migration repair --status applied`. A
quantidade e a última versão devem ser verificadas antes de qualquer `db push`.

O `roles.sql` pode conter operações sobre papéis gerenciados que o usuário `postgres`
do projeto não tem permissão para repetir. Cada erro deve ser avaliado individualmente.
Se o privilégio já existir no destino, registrar a equivalência; nunca remover
genericamente `ON_ERROR_STOP` nem ignorar o arquivo inteiro.

### 14.3 Restaurar Storage

1. Recriar/verificar buckets e propriedades conforme migrations e inventário.
2. Enviar objetos preservando caminhos, tipos MIME e metadados disponíveis.
3. Comparar contagem, tamanho e checksums com o manifesto.
4. Confirmar leitura pública somente nos buckets que devem ser públicos.
5. Não habilitar escrita anônima como atalho de restauração.

### 14.4 Recriar configurações fora do banco

Reaplicar e revisar:

- Auth Site URL e Redirect URLs;
- chaves e variáveis novas do projeto de recuperação;
- domínio/CORS quando houver promoção;
- configurações de Storage e API;
- Edge Functions, caso existam no futuro;
- integrações e monitor externo, somente se o ambiente for promovido.

Chaves antigas não devem ser copiadas do backup; gerar e distribuir novas credenciais.

### 14.5 Validar

- [ ] Migrations e estrutura esperada estão presentes.
- [ ] RLS pública e administrativa continuam ativas.
- [ ] Testes SQL/pgTAP aplicáveis passam.
- [ ] RPC `get_public_catalog('massari')` retorna contrato válido.
- [ ] `contract_version` e `catalog_version` são as esperadas.
- [ ] Categorias, produtos, variantes, adicionais, horários e zonas estão presentes.
- [ ] Contagem/checksums do Storage conferem.
- [ ] Frontend de teste consome apenas o projeto isolado.
- [ ] `/status`, health check e smoke test passam no ambiente isolado.

Somente depois dessa validação o ambiente pode ser considerado candidato a recuperação.
Promover um projeto restaurado exige novo processo de release e aprovação explícita.

## 15. Teste periódico de restauração

O teste deve produzir evidência, não apenas terminar sem erro.

1. Selecionar uma geração recente e uma semanal mais antiga.
2. Restaurar em ambiente isolado seguindo a seção 14.
3. Medir o tempo até a conclusão do smoke test.
4. Comparar com RTO de 4 horas.
5. Confirmar que o ponto restaurado respeita o RPO declarado.
6. Registrar divergências de contagem, erros e passos implícitos.
7. Atualizar o procedimento por PR quando houver lacuna.
8. Excluir o projeto temporário somente depois de preservar o relatório e verificar o
   alvo exato da exclusão.

Falha no teste torna a estratégia **não aprovada** para RC1 até correção e repetição.

## 16. Responsabilidades

| Atividade                          | Executor                                     | Aprovação                                       |
| ---------------------------------- | -------------------------------------------- | ----------------------------------------------- |
| Executar backup diário/pré-release | Responsável técnico                          | —                                               |
| Verificar manifesto e checksums    | Segundo verificador ou responsável designado | Responsável técnico                             |
| Custodiar chave de criptografia    | Responsável de negócio                       | Responsável técnico como recuperação controlada |
| Transferir e aplicar retenção      | Responsável operacional                      | Responsável técnico                             |
| Autorizar restauração              | Responsável técnico                          | Responsável de negócio                          |
| Executar teste de restauração      | Responsável técnico                          | Responsável pela homologação                    |
| Aprovar resultado para RC1         | Responsável técnico                          | Responsável de negócio                          |

No MVP, uma pessoa pode acumular papéis, mas deve registrar execução e aprovação como
ações distintas. A chave de criptografia deve possuir mecanismo de recuperação que não
dependa exclusivamente de uma única pessoa ou equipamento.

## 17. Checklist de cada geração

- [ ] Ambiente e destino confirmados.
- [ ] Exportação de roles, schema e dados concluída.
- [ ] Storage copiado ou bucket vazio registrado.
- [ ] Inventário de configurações atualizado.
- [ ] Manifesto completo.
- [ ] Checksums gerados e verificados.
- [ ] Pacote criptografado e testado.
- [ ] Cópia local secundária validada.
- [ ] Cópia off-site validada.
- [ ] Segredos ausentes do pacote e dos registros.
- [ ] Temporários não criptografados tratados.
- [ ] Retenção aplicada sem remover a última geração validada.
- [ ] Responsável, data e resultado registrados.

## 18. Modelo de registro

```text
Backup ID:
Data/hora (America/Sao_Paulo):
Tipo: diário | semanal | pré-release | pós-mudança | incidente
Ambiente:
Responsável:

Commit publicado:
Contract version:
Catalog version:
Supabase CLI:
PostgreSQL client:

Banco:
- roles.sql:
- schema.sql:
- data.sql:

Storage:
- buckets:
- objetos:
- tamanho:

Manifesto e checksums verificados:
Pacote criptografado verificado:
Cópia local secundária:
Cópia off-site:
Retenção aplicada:

Resultado: válido | inválido
Último teste de restauração associado:
Observações e ações necessárias:
```

## 19. Critérios de aprovação para RC1

A Sprint 3B.5 e a estratégia de backup só podem ser consideradas operacionalmente
aprovadas para RC1 quando:

- [x] destino off-site e responsáveis foram definidos;
- [x] uma geração completa foi produzida sem segredos;
- [x] banco e estado do Storage foram preservados;
- [x] checksums e criptografia foram verificados;
- [x] a restauração foi executada em projeto isolado;
- [x] RPC, RLS, catálogo e smoke test foram aprovados;
- [x] RPO de 24 horas e RTO de 4 horas foram demonstrados;
- [x] registro e evidências do teste foram preservados.

O primeiro ciclo real foi concluído em 2026-08-02. O pacote criptografado foi preservado
na pasta privada `MASSARI BACKUPS` do Google Drive operacional, sob a conta
`massarimassas@gmail.com`, e sua cópia remota foi validada pelo SHA-256
`6619a577852efb88de8ccd01af1c021676affddacb3e213ca60c20e3128b72ed`. O teste de
restauração isolada comprovou RTO de 10 minutos e 26 segundos. Consulte o relatório
referenciado abaixo para as evidências completas.

## 20. Referências

- [Runbook operacional](./runbook.md)
- [Processo de release](./release-process.md)
- [Primeiro teste real de restauração](./restore-tests/2026-08-02-initial-restore-validation.md)
- [ADR-005 — Estratégia de Storage](../adr/ADR-005-storage-strategy.md)
- [ADR-006 — Convenções de banco](../adr/ADR-006-database-conventions.md)
- [ADR-012 — Contrato do catálogo público](../adr/ADR-012-public-catalog-contract.md)
- [ADR-015 — Estratégia de dados iniciais](../adr/ADR-015-initial-data-strategy.md)
- [Supabase — Database Backups](https://supabase.com/docs/guides/platform/backups)
- [Supabase — Backup and Restore using the CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
- [Supabase — Download Objects](https://supabase.com/docs/guides/storage/management/download-objects)
