# Processo de release — Massari

## 1. Objetivo e princípios

Este documento define como uma alteração sai do desenvolvimento, passa por revisão e
homologação e chega ao ambiente público do Massari. O processo busca garantir que toda
publicação seja identificável, reproduzível, validada e reversível.

Princípios obrigatórios:

- a branch `main` representa um estado aprovado e publicável;
- nenhuma alteração funcional entra diretamente em `main`;
- todo merge passa por Pull Request (PR) e pelo CI obrigatório;
- o deploy do frontend é automático a partir de `main` pelo Cloudflare Pages;
- migrations são forward-first e seguem **expand → migrate → contract**;
- uma release não deve depender de passos manuais não registrados;
- credenciais e variáveis de ambiente nunca entram em commits, artefatos ou registros;
- falha em qualquer gate interrompe a promoção da versão.

## 2. Ambientes e fontes de verdade

| Ambiente            | Finalidade                                                    | Fonte                               |
| ------------------- | ------------------------------------------------------------- | ----------------------------------- |
| **Local**           | Desenvolvimento e validação antes do PR                       | Branch de trabalho + Supabase local |
| **Preview**         | Revisão visual/funcional do PR, quando gerado pelo Cloudflare | Commit do PR                        |
| **Produção atual**  | Ambiente público do MVP enquanto não houver staging separado  | `main` aprovada                     |
| **Homologação RC1** | Bateria final sobre um commit congelado                       | Tag de release candidate            |

Fontes de verdade:

- **Código e migrations:** repositório oficial no GitHub.
- **Qualidade automatizada:** workflow `CI` do GitHub Actions.
- **Build publicado:** deploy associado ao commit no Cloudflare Pages.
- **Identidade em execução:** commit e data do build exibidos em `/status`.
- **Conteúdo publicado:** `catalog_version` retornada pelo contrato público.
- **Disponibilidade:** Better Stack e health check reproduzível.

## 3. Estratégia de versionamento

O Massari adota [Semantic Versioning](https://semver.org/) para releases marcadas:

```text
MAJOR.MINOR.PATCH
```

- **MAJOR:** mudança incompatível no contrato público ou no comportamento operacional.
- **MINOR:** nova funcionalidade compatível.
- **PATCH:** correção compatível, documentação operacional ou hardening sem quebra.

Enquanto o produto estiver em preparação para o primeiro Go Live, as versões permanecem
em `0.x.y`. A primeira versão pública aprovada será `v1.0.0`.

Release candidates utilizam sufixo de pré-release:

```text
v1.0.0-rc.1
v1.0.0-rc.2
```

Regras:

- tags são criadas somente após aprovação do commit correspondente;
- uma tag publicada nunca é movida ou reutilizada;
- correções após uma RC geram novo commit e nova RC;
- o número do `package.json` não substitui a tag Git nem identifica sozinho o deploy;
- `contract_version` e `catalog_version` têm responsabilidades próprias e não são a
  versão da aplicação.

## 4. Fluxo Git

```text
Issue/escopo aprovado
        │
        ▼
Branch curta
        │
        ▼
Implementação + validação local
        │
        ▼
Pull Request para main
        │
        ├──► CI obrigatório
        ├──► revisão de escopo e segurança
        └──► Preview/smoke test quando aplicável
        │
        ▼
Merge aprovado
        │
        ▼
Deploy automático Cloudflare Pages
        │
        ▼
Verificação pós-deploy
```

### 4.1 Branches

- Criar branch curta a partir da `main` atualizada.
- Usar nome descritivo com prefixo coerente, por exemplo:
  - `feature/<descricao>`;
  - `fix/<descricao>`;
  - `security/<descricao>`;
  - `docs/<descricao>`.
- Não reutilizar uma branch já integrada para trabalho não relacionado.
- Manter cada PR com uma única responsabilidade principal.

### 4.2 Commits

Usar mensagens objetivas, preferencialmente no padrão:

```text
feat: descrição
fix: descrição
security: descrição
docs: descrição
chore: descrição
```

Commits não devem conter arquivos gerados localmente, `.env`, chaves, tokens, dumps ou
dados pessoais.

### 4.3 Pull Request

O PR deve registrar:

- problema ou objetivo;
- escopo incluído e explicitamente excluído;
- riscos e impacto em contratos, dados e operação;
- validações executadas;
- screenshots para mudança visual;
- migrations e estratégia de compatibilidade, quando houver;
- procedimento de rollback ou justificativa de não aplicabilidade.

## 5. Gates obrigatórios para merge

Um PR só pode entrar em `main` quando todos os itens aplicáveis estiverem aprovados:

- [ ] Escopo revisado e sem mudança funcional não autorizada.
- [ ] Nenhum segredo, credencial, dump ou dado pessoal no diff.
- [ ] Branch atualizada e conflitos resolvidos conscientemente.
- [ ] Workflow **CI / Quality** aprovado.
- [ ] Instalação reproduzível com `npm ci`.
- [ ] `npm run format:check` aprovado.
- [ ] `npm run lint` aprovado.
- [ ] `npm run typecheck` aprovado.
- [ ] `npm run build` aprovado.
- [ ] Artefato `apps/web/dist` gerado pelo CI.
- [ ] Testes específicos da alteração executados, quando existentes.
- [ ] Preview validado para alterações de UI ou fluxo.
- [ ] Compatibilidade de rollback confirmada para mudanças de banco/contrato.
- [ ] Revisão humana registrada no PR.

Force push, exclusão da `main` e merge com check obrigatório falhando permanecem
bloqueados pela proteção da branch.

## 6. Regras para migrations e contratos

1. Toda migration é versionada, pequena e aplicada na ordem do repositório.
2. Nunca executar `db reset`, seed inicial ou rollback destrutivo em produção.
3. Mudanças incompatíveis são divididas em:
   - **expand:** adicionar estrutura compatível;
   - **migrate:** mover/adaptar dados e consumidores;
   - **contract:** remover legado somente após encerrar a janela de rollback.
4. O frontend anterior deve continuar compatível durante a janela operacional de
   reversão.
5. Alterar a forma do JSON público exige avaliação de `contract_version`.
6. Alterar conteúdo publicável deve respeitar o incremento automático da
   `catalog_version`; nunca editar o contador manualmente.
7. Migration aplicada não é revertida automaticamente junto com rollback do frontend.

## 7. Preparação de uma release

Antes de promover uma versão para RC ou Go Live:

- [ ] Definir versão e commit candidato.
- [ ] Congelar novas funcionalidades para esse ciclo.
- [ ] Confirmar que todos os PRs incluídos foram aprovados.
- [ ] Confirmar CI verde no commit candidato.
- [ ] Revisar migrations e ordem de aplicação.
- [ ] Confirmar variáveis do Cloudflare e do Supabase sem revelar valores.
- [ ] Confirmar headers de segurança e CSP.
- [ ] Confirmar que `/status` não expõe informações sensíveis.
- [ ] Revisar riscos conhecidos e pendências aceitas.
- [ ] Confirmar responsável técnico, responsável pela homologação e aprovador.
- [ ] Definir último deploy estável para rollback.
- [ ] Abrir um registro de release usando o modelo da seção 14.

## 8. Checklist de homologação

Executar sobre o commit exato que será marcado, em janela anônima e sem ferramentas de
desenvolvimento autenticadas:

### 8.1 Build e identidade

- [ ] CI completo aprovado.
- [ ] Build de produção concluído sem aviso bloqueante.
- [ ] Commit em `/status` corresponde ao candidato.
- [ ] Data do build está coerente.
- [ ] `catalog_version` corresponde ao catálogo esperado.

### 8.2 Catálogo e produto

- [ ] Identidade visual, logo e fontes carregam.
- [ ] Categorias e produtos reais carregam da RPC.
- [ ] Preço direto e “a partir de” estão corretos.
- [ ] Variantes e adicionais respeitam mínimos e máximos.
- [ ] Quantidade e total são calculados corretamente.
- [ ] Imagens publicadas carregam; fallback funciona quando não há imagem.

### 8.3 Carrinho e regras comerciais

- [ ] Adicionar, editar e remover item funciona.
- [ ] Carrinho persiste após recarregar a página.
- [ ] Modalidade habilitada pela loja é respeitada.
- [ ] Horário e `operation_mode` são aplicados.
- [ ] Pedido mínimo é calculado corretamente.
- [ ] CEP preenche endereço.
- [ ] Distância, zona e taxa são calculadas automaticamente.

### 8.4 Checkout

- [ ] Nome e endereço obrigatórios são validados.
- [ ] PIX, dinheiro/troco e cartão crédito/débito funcionam.
- [ ] Observações entram na mensagem.
- [ ] Mensagem contém itens, valores, endereço, pagamento e total corretos.
- [ ] `wa.me` abre em celular e desktop.
- [ ] Fallback de copiar mensagem preserva exatamente o conteúdo.

### 8.5 Operação, segurança e compatibilidade

- [ ] `/status` apresenta estado coerente.
- [ ] `npm run health:check` aprovado.
- [ ] Better Stack permanece **Up**.
- [ ] Nenhum erro de CSP no console durante o fluxo.
- [ ] Headers de segurança presentes.
- [ ] Fluxo validado em viewport móvel e desktop.
- [ ] Navegadores-alvo definidos para a RC foram testados.
- [ ] Nenhuma regressão crítica de acessibilidade conhecida.

## 9. Smoke test obrigatório pós-deploy

Depois de cada publicação em `main`:

1. Aguardar o Cloudflare concluir o deploy do commit esperado.
2. Abrir `https://cardapiomassari.pages.dev` em janela anônima.
3. Abrir `https://cardapiomassari.pages.dev/status`.
4. Confirmar commit, build e `catalog_version`.
5. Executar `npm run health:check`.
6. Abrir uma categoria e configurar um produto com opção.
7. Adicionar ao carrinho e validar subtotal.
8. Informar CEP de teste e confirmar taxa.
9. Preencher checkout e gerar a mensagem do WhatsApp sem enviar pedido real.
10. Confirmar **Up** no Better Stack em nova verificação.
11. Registrar resultado e horário na release.

Falha no smoke test mantém a release aberta e inicia rollback ou correção, conforme o
impacto.

## 10. Critérios para cancelar uma release

Cancelar ou interromper a promoção quando ocorrer qualquer condição abaixo:

- CI obrigatório falhou ou foi ignorado;
- commit em produção não corresponde ao aprovado;
- migration não foi testada desde banco limpo ou quebra rollback compatível;
- segredo ou dado pessoal foi incluído no artefato/diff;
- catálogo, carrinho, entrega, pagamento ou WhatsApp apresenta regressão crítica;
- CSP ou headers bloqueiam integração legítima;
- `/status`, health check ou Better Stack apresenta falha não explicada;
- backup obrigatório para a mudança não foi confirmado;
- não há responsável disponível para acompanhar e reverter a publicação;
- existe divergência entre taxa/total mostrado e mensagem final;
- um risco bloqueante não possui mitigação aprovada.

Release cancelada não recebe tag final. Corrigir em nova branch/PR e reiniciar os gates
aplicáveis.

## 11. Rollback

O rollback operacional detalhado está no
[Runbook operacional](./runbook.md#8-rollback-do-frontend). Em resumo:

1. Confirmar que a falha foi introduzida pelo deploy.
2. Identificar o último deploy aprovado e compatível com banco/RPC atuais.
3. Promover/restaurar esse deploy no Cloudflare Pages.
4. Registrar commits anterior e restaurado.
5. Executar `/status`, health check e smoke test.
6. Aguardar o Better Stack retornar **Up**.

Não usar rollback do frontend para desfazer migration. Quando uma versão anterior não é
compatível com o banco atual, interromper e preparar correção forward via PR e CI.

## 12. Aprovação da RC1

A RC1 pode ser criada somente quando:

- [ ] Escopo do MVP está congelado.
- [ ] Sprint 3B.5 (backups) foi aprovada.
- [ ] CI está verde no commit candidato.
- [ ] Checklist de homologação foi executado sem bloqueador.
- [ ] Lighthouse e testes finais definidos para o Marco 4 foram registrados.
- [ ] Segurança final não apresenta achado crítico ou alto não aceito.
- [ ] Runbook, rollback e responsáveis foram revisados.
- [ ] Pendências aceitas estão documentadas com impacto e responsável.
- [ ] Responsável técnico e aprovador de negócio deram aceite explícito.

Após aprovação, criar tag imutável, por exemplo `v1.0.0-rc.1`, no commit homologado. Uma
correção posterior exige nova tag (`rc.2`, `rc.3` etc.); não mover a tag anterior.

## 13. Aprovação do Go Live

O Go Live exige:

- [ ] RC aprovada sem bloqueador aberto.
- [ ] Domínio definitivo, DNS e TLS validados.
- [ ] HSTS configurado somente após confirmação do domínio e HTTPS.
- [ ] Variáveis e URLs permitidas revisadas para o domínio definitivo.
- [ ] Backup e restauração conforme estratégia aprovada.
- [ ] Better Stack monitorando o endereço que os clientes utilizarão.
- [ ] Responsáveis pela publicação, validação e rollback disponíveis.
- [ ] Janela de publicação e período de operação assistida definidos.
- [ ] Smoke test final pronto para execução.
- [ ] Aprovação explícita do responsável técnico e do responsável de negócio.

Após o smoke test do Go Live, criar a tag final `v1.0.0` no commit aprovado e registrar
qual RC originou a versão. Não declarar produção concluída antes da validação externa.

## 14. Registro de release

```text
Release:
Tipo: preview | produção | RC | Go Live
Versão/tag:
Commit:
Data e hora (America/Sao_Paulo):

Escopo incluído:
PRs incluídos:
Migrations incluídas:
Contract version:
Catalog version esperada:

Responsável técnico:
Responsável pela homologação:
Aprovador de negócio:

CI:
Preview:
Checklist de homologação:
Riscos conhecidos aceitos:
Último deploy estável para rollback:

Deploy iniciado:
Deploy concluído:
Commit confirmado em /status:
Health check:
Smoke test:
Better Stack:

Resultado: aprovada | cancelada | revertida
Rollback executado (se aplicável):
Observações e ações posteriores:
```

Não registrar credenciais, tokens, headers de autorização, dados pessoais ou respostas
internas do Supabase.

## 15. Responsabilidades

| Etapa                            | Executor                     | Aprovação                                              |
| -------------------------------- | ---------------------------- | ------------------------------------------------------ |
| Definir escopo                   | Responsável pelo produto     | Responsável de negócio                                 |
| Implementar e validar localmente | Responsável técnico          | —                                                      |
| Abrir PR e apresentar evidências | Autor da mudança             | Revisor técnico                                        |
| Validar CI e compatibilidade     | Revisor técnico              | Revisor técnico                                        |
| Homologar experiência            | Responsável pela homologação | Responsável de negócio                                 |
| Autorizar merge/release          | Responsável técnico          | Responsável de negócio quando houver impacto funcional |
| Acompanhar deploy                | Responsável técnico          | —                                                      |
| Executar smoke test              | Responsável pela homologação | Responsável técnico                                    |
| Executar rollback                | Responsável técnico          | Responsável pelo incidente                             |
| Aprovar RC1/Go Live              | Responsável técnico          | Responsável de negócio                                 |

No MVP, a mesma pessoa pode acumular papéis, mas deve registrar cada aceite separadamente.
O autor não deve considerar a própria implementação homologada sem executar os gates e
registrar as evidências.

## 16. Referências

- [Runbook operacional](./runbook.md)
- [Diagnóstico inicial de disponibilidade](./availability-diagnostics.md)
- [ADR-001 — Stack](../adr/ADR-001-stack.md)
- [ADR-004 — Segurança do catálogo público](../adr/ADR-004-public-catalog-security.md)
- [ADR-005 — Estratégia de Storage](../adr/ADR-005-storage-strategy.md)
- [ADR-006 — Convenções de banco](../adr/ADR-006-database-conventions.md)
- [ADR-012 — Contrato do catálogo público](../adr/ADR-012-public-catalog-contract.md)
- [ADR-013 — Acesso público aos dados](../adr/ADR-013-public-data-access.md)
- [ADR-014 — Matriz de acesso administrativo](../adr/ADR-014-administrative-access-matrix.md)
- [ADR-015 — Estratégia de dados iniciais](../adr/ADR-015-initial-data-strategy.md)
