# Runbook operacional — Massari

## 1. Objetivo e escopo

Este documento orienta o diagnóstico, a contenção, a recuperação e o encerramento de
incidentes no cardápio digital Massari. Ele foi escrito para que outra pessoa consiga
operar o MVP sem depender de conhecimento implícito sobre sua implementação.

O runbook cobre:

- disponibilidade do frontend no Cloudflare Pages;
- carregamento do catálogo público pelo Supabase;
- mídia pública do catálogo;
- consulta de CEP pela BrasilAPI;
- geocodificação pelo Nominatim/OpenStreetMap;
- cálculo de entrega, checkout e abertura do WhatsApp;
- interpretação do Better Stack;
- rollback do frontend para um deploy estável.

O runbook não autoriza:

- alterar migrations, tabelas, RLS, RPCs ou dados de produção durante o diagnóstico;
- divulgar chaves, tokens, URLs internas, identificadores do Supabase ou dados de clientes;
- restaurar banco de dados sem o procedimento de backup e restauração aprovado;
- corrigir diretamente a branch `main` sem passar pelo CI.

## 2. Arquitetura operacional resumida

```text
GitHub (main + CI)
        │
        ▼
Cloudflare Pages ───────────────► Better Stack
        │                          monitor externo e alerta por e-mail
        │
        ├──► Supabase RPC `get_public_catalog`
        │        └──► PostgreSQL + Storage
        │
        ├──► BrasilAPI (CEP)
        ├──► Nominatim/OpenStreetMap (geocodificação de contingência)
        └──► WhatsApp (`wa.me`)
```

Pontos públicos de verificação:

- Cardápio: `https://cardapiomassari.pages.dev`
- Status: `https://cardapiomassari.pages.dev/status`

A página `/status` apresenta somente informações não sensíveis: disponibilidade do
frontend, saúde das dependências, saúde do fluxo de pedido, commit, data do build e
`catalog_version`.

## 3. Papéis durante um incidente

Mesmo que uma única pessoa exerça todos os papéis no MVP, registre quem executou cada
responsabilidade:

- **Responsável pelo incidente:** coordena, registra horários e decide o encerramento.
- **Responsável técnico:** diagnostica e executa rollback ou correção aprovada.
- **Responsável pela operação:** confirma impacto comercial e valida o pedido após a
  recuperação.

Nunca realizar duas ações corretivas simultâneas sem registrar qual hipótese cada uma
pretende validar.

## 4. Severidade e prioridade

| Nível     | Exemplo                                                                     | Resposta inicial            |
| --------- | --------------------------------------------------------------------------- | --------------------------- |
| **SEV-1** | Site indisponível, catálogo não carrega para todos ou checkout impossível   | Imediata                    |
| **SEV-2** | Entrega/CEP degradado, imagens indisponíveis ou WhatsApp falha parcialmente | Até 30 min                  |
| **SEV-3** | Erro visual ou funcional com alternativa segura e sem perda do pedido       | Próximo período operacional |

Elevar a severidade se o problema estiver afetando pedidos durante o horário de
funcionamento ou se o impacto estiver aumentando.

## 5. Diagnóstico inicial

### 5.1 Confirmar e registrar o impacto

1. Anotar data e hora em `America/Sao_Paulo`.
2. Registrar quem informou a falha e qual ação não funciona.
3. Abrir o cardápio em janela anônima, preferencialmente também em outra rede.
4. Abrir `/status` e registrar:
   - estado geral;
   - commit;
   - data do build;
   - `catalog_version`;
   - dependências marcadas como indisponíveis ou degradadas.
5. Consultar o monitor do Better Stack e verificar se o incidente está aberto, quando
   começou e se o alvo é o cardápio público.
6. Classificar o incidente e evitar qualquer mudança antes de concluir este registro.

### 5.2 Executar a verificação reproduzível

Na raiz do repositório oficial:

```bash
npm run health:check
```

Para incluir a RPC pública, disponibilizar no terminal, sem gravar em arquivo ou colar
no relatório:

```text
HEALTHCHECK_SUPABASE_URL
HEALTHCHECK_SUPABASE_KEY
HEALTHCHECK_STORE_SLUG
```

O script não imprime os valores. Se não houver acesso seguro às variáveis, use `/status`
e os painéis dos fornecedores; não copie credenciais de produção para máquinas ou
mensagens não autorizadas.

### 5.3 Isolar o componente

| Evidência                                             | Componente provável                               |
| ----------------------------------------------------- | ------------------------------------------------- |
| Better Stack está **Down** e a raiz não abre          | Cloudflare Pages, domínio/DNS ou TLS              |
| Raiz abre, mas `/status` falha ao carregar o catálogo | Supabase ou RPC pública                           |
| Catálogo funciona, mas imagens falham                 | Supabase Storage ou referência de mídia           |
| CEP não completa endereço                             | BrasilAPI                                         |
| CEP é encontrado, mas não há distância/taxa           | Coordenadas da BrasilAPI ou Nominatim             |
| Pedido é montado, mas não abre conversa               | URL/número do WhatsApp, navegador ou app          |
| `/status` está saudável, mas o fluxo falha            | Regressão funcional; executar smoke test completo |

## 6. Como interpretar o Better Stack

- **Up:** o cardápio respondeu à última verificação externa. Isso não prova que catálogo,
  entrega e checkout estão funcionais; confirme em `/status` e no smoke test.
- **Pending:** monitor novo ou aguardando a primeira verificação. Não tratar como
  indisponibilidade até existir uma leitura.
- **Down/incident:** confirmar o horário de início, abrir a raiz em outra rede e seguir o
  procedimento do Cloudflare.
- **Recuperado:** aguardar uma nova leitura **Up** e concluir o checklist pós-incidente
  antes de encerrar.

O monitor verifica a aplicação a cada três minutos. Portanto, a interface pode ter
voltado antes de o estado do Better Stack ser atualizado. Não pause ou exclua o monitor
para ocultar um alerta.

## 7. Procedimentos por cenário

### 7.1 Cloudflare Pages indisponível

1. Confirmar **Down** no Better Stack e falha em outra rede.
2. Verificar no Cloudflare Pages o status do último deploy e o commit publicado.
3. Comparar o commit com `/status` (quando acessível) e com a `main` no GitHub.
4. Verificar se o CI desse commit foi aprovado.
5. Se a falha começou após um deploy, executar o rollback descrito na seção 8.
6. Se não houve deploy recente, consultar o status do Cloudflare e verificar domínio,
   DNS e certificado antes de alterar código.
7. Após recuperação, validar raiz, `/status`, Better Stack e smoke test.

### 7.2 RPC pública ou catálogo falhando

1. Confirmar que o frontend abre e que `/status` marca **Catálogo público** como
   indisponível.
2. Consultar o status do Supabase.
3. Verificar os logs da RPC `get_public_catalog` sem registrar tokens ou respostas com
   dados internos.
4. Confirmar que a loja `massari` permanece publicada e que a RPC retorna contrato
   válido.
5. Comparar `contract_version` esperado e `catalog_version`; não editar a versão
   manualmente.
6. Se a falha coincide com deploy do frontend, avaliar rollback do frontend.
7. Se coincide com migration, interromper mudanças adicionais e tratar como incidente
   de banco. Rollback de frontend só é seguro quando o contrato atual permanece
   compatível com a versão anterior.

### 7.3 Supabase indisponível

1. Confirmar falha simultânea da RPC e, quando houver mídia publicada, do Storage.
2. Consultar o status oficial do Supabase e o painel do projeto.
3. Não reaplicar migrations, seed ou reset no projeto de produção.
4. Manter o carrinho do cliente intacto e comunicar indisponibilidade temporária se o
   frontend ainda estiver acessível.
5. Aguardar recuperação do fornecedor ou seguir sua orientação oficial.
6. Depois da recuperação, executar health check, validar catálogo, mídia e um pedido
   completo antes de encerrar.

### 7.4 Mídia do catálogo falhando

1. Confirmar que texto, preços e checkout continuam funcionando.
2. Verificar em `/status` se **Mídia do catálogo** está indisponível. O estado
   **Aguardando conteúdo** significa apenas que não há imagem publicada para teste.
3. Verificar disponibilidade do Storage, bucket `catalog-media` e policies versionadas.
4. Conferir se o `image_path` publicado corresponde a um objeto existente.
5. Não tornar o bucket gravável ou expor credenciais como solução emergencial.

### 7.5 BrasilAPI indisponível

1. Confirmar que o catálogo e o carrinho funcionam e que a falha ocorre ao consultar o
   CEP.
2. Verificar **Consulta de CEP** em `/status` e a disponibilidade pública da BrasilAPI.
3. Tentar novamente uma única vez após curto intervalo; evitar repetição automática em
   massa.
4. Não enviar número ou complemento do cliente a serviços externos.
5. Registrar como degradação de entrega. Não inventar taxa nem zona manualmente.
6. Quando o serviço voltar, validar CEP conhecido, endereço preenchido e taxa calculada.

### 7.6 Nominatim/OpenStreetMap indisponível

O Nominatim é usado como contingência quando a resposta da BrasilAPI não fornece
coordenadas utilizáveis.

1. Confirmar que o CEP foi localizado, mas a distância não foi calculada.
2. Verificar **Geocodificação** em `/status` e o estado do OpenStreetMap/Nominatim.
3. Respeitar os limites de uso; não executar consultas repetidas para testar carga.
4. Não trocar o provedor nem inserir uma chave paga durante o incidente.
5. Revalidar um CEP sem coordenadas embutidas quando o serviço se recuperar.

### 7.7 Cálculo de entrega incorreto

1. Registrar CEP, distância exibida, zona e taxa esperada, sem registrar nome, número ou
   complemento do cliente.
2. Confirmar coordenadas e regras publicadas da loja e das zonas.
3. Verificar se a `catalog_version` mudou recentemente.
4. Não ajustar taxa diretamente no frontend ou no banco durante o diagnóstico.
5. Se houver risco de cobrança incorreta, classificar como SEV-1 e suspender a validação
   do pedido até uma correção passar pelo CI e homologação.

### 7.8 Checkout ou WhatsApp falhando

1. Confirmar que o carrinho e a mensagem continuam íntegros.
2. Validar os campos obrigatórios, modalidade, pagamento e número público configurado.
3. Testar `wa.me` em navegador móvel e desktop.
4. Se o WhatsApp não abrir, usar a ação de copiar a mesma mensagem e tentar novamente
   ou abrir o WhatsApp Web. Nunca descartar ou limpar o pedido por essa falha.
5. Se a mensagem estiver incorreta, registrar o exemplo sem dados pessoais e tratar como
   regressão do frontend.

### 7.9 Catálogo vazio ou incompleto

1. Verificar se `/status` considera o fluxo **Degradado** e registrar a
   `catalog_version`.
2. Confirmar que existem categorias, produtos ativos, ao menos uma modalidade habilitada
   e número do WhatsApp no contrato público.
3. Comparar a resposta com a última versão aprovada do catálogo.
4. Não executar o seed inicial sobre produção como tentativa de recuperação.
5. Corrigir dados somente por procedimento administrativo autorizado e validar o
   incremento automático da `catalog_version`.

## 8. Rollback do frontend

Use rollback quando houver evidência de regressão introduzida pelo último deploy. Não use
rollback para indisponibilidade geral de fornecedor ou para desfazer migration.

1. Identificar o último deploy estável pelo commit e pelo registro de release.
2. Confirmar que esse frontend continua compatível com a RPC e o banco atuais. A regra é
   **expand → migrate → contract**: versões anteriores devem continuar funcionando
   durante a janela de rollback.
3. No Cloudflare Pages, abrir o projeto Massari e a lista de deploys.
4. Selecionar o último deploy de produção aprovado, conferir commit e data e escolher a
   opção de rollback/promover para produção.
5. Registrar responsável, commit anterior, commit restaurado, horário e motivo.
6. Aguardar a publicação concluir; não disparar outro deploy simultaneamente.
7. Abrir a raiz e `/status` em janela anônima.
8. Executar `npm run health:check` e o checklist pós-incidente.
9. Confirmar **Up** no Better Stack em uma verificação posterior.

Se o rollback não for compatível com o banco atual, interromper. Não reverter migrations
destrutivamente. Preparar correção forward compatível, submetê-la ao CI e seguir o
processo de release.

## 9. Smoke test e checklist pós-incidente

Executar em janela anônima e, quando possível, em celular e em rede móvel:

- [ ] Better Stack está **Up** após uma nova verificação.
- [ ] Raiz do cardápio responde e exibe a identidade Massari.
- [ ] `/status` abre e não expõe credenciais ou identificadores internos.
- [ ] Commit e data do build correspondem à versão que deveria estar publicada.
- [ ] Catálogo público está operacional e a `catalog_version` é coerente.
- [ ] Categorias e produtos estão visíveis.
- [ ] Um produto com variante/adicional pode ser configurado e adicionado ao carrinho.
- [ ] Carrinho preserva itens durante o fluxo.
- [ ] CEP conhecido preenche endereço e calcula distância, zona e taxa.
- [ ] Pedido mínimo, horário e modalidade são aplicados corretamente.
- [ ] Checkout aceita pagamento e observações.
- [ ] Mensagem final contém itens, endereço, taxa, total e pagamento corretos.
- [ ] WhatsApp ou WhatsApp Web abre; a alternativa de copiar mantém a mesma mensagem.
- [ ] `npm run health:check` termina sem falha para os componentes verificados.

## 10. Critérios para reabrir o sistema e encerrar o incidente

O incidente só pode ser encerrado quando:

1. a causa imediata foi removida ou existe mitigação segura documentada;
2. o Better Stack registrou o alvo como **Up** em nova verificação;
3. `/status` não apresenta falha relacionada ao incidente;
4. o smoke test aplicável foi concluído;
5. não há perda do carrinho nem cobrança/taxa incorreta conhecida;
6. o commit e a `catalog_version` em operação foram registrados;
7. impacto, duração, ação executada e responsável foram documentados;
8. ações preventivas receberam responsável e prazo, quando necessárias.

Um fornecedor ainda marcado como degradado pode justificar encerramento apenas quando a
funcionalidade afetada não é necessária para aceitar pedidos com segurança e a limitação
está explícita no registro do incidente.

## 11. Modelo de registro de incidente

```text
ID:
Título:
Severidade: SEV-1 | SEV-2 | SEV-3
Início (America/Sao_Paulo):
Detecção: Better Stack | cliente | operação | teste
Responsável pelo incidente:

Impacto observado:
Componentes afetados:
Commit publicado:
Catalog version:

Linha do tempo:
- HH:MM — evento/ação

Causa imediata:
Causa raiz (se conhecida):
Contenção aplicada:
Correção ou rollback:
Versão restaurada/publicada:

Validações pós-incidente:
- Better Stack Up:
- /status saudável:
- Health check:
- Smoke test:

Fim (America/Sao_Paulo):
Duração:
Ações preventivas, responsáveis e prazos:
```

Não incluir tokens, chaves, dados pessoais, headers de autorização ou respostas completas
que contenham informações internas.

## 12. Manutenção do runbook

Revisar este documento quando houver mudança em hospedagem, domínio, RPC pública,
Storage, fornecedor de CEP/geocodificação, checkout, observabilidade ou processo de
release. Toda alteração deve preservar a compatibilidade com os ADRs aprovados.

## 13. Referências

- [Diagnóstico inicial de disponibilidade](./availability-diagnostics.md)
- [ADR-001 — Stack](../adr/ADR-001-stack.md)
- [ADR-004 — Segurança do catálogo público](../adr/ADR-004-public-catalog-security.md)
- [ADR-005 — Estratégia de Storage](../adr/ADR-005-storage-strategy.md)
- [ADR-010 — Horários comerciais](../adr/ADR-010-business-hours.md)
- [ADR-011 — Zonas de entrega](../adr/ADR-011-delivery-zones.md)
- [ADR-012 — Contrato do catálogo público](../adr/ADR-012-public-catalog-contract.md)
- [ADR-013 — Acesso público aos dados](../adr/ADR-013-public-data-access.md)
- [ADR-014 — Matriz de acesso administrativo](../adr/ADR-014-administrative-access-matrix.md)
- [ADR-015 — Estratégia de dados iniciais](../adr/ADR-015-initial-data-strategy.md)
