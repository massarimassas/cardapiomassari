# Plano de homologação da RC1 — Massari

## 1. Objetivo

Este documento define como comprovar que o Massari está apto a receber a tag
`v1.0.0-rc.1` e avançar para a decisão de Go Live. A homologação coleta evidências sobre
o produto já existente; ela não autoriza novas funcionalidades, refatorações, mudanças
arquiteturais ou ajustes cosméticos sem impacto bloqueante.

O commit inicial liberado para planejamento é
`a6a6343ffdc47007646e6d5236a85c253e7f3c59`. A Sprint 4.2 deve registrar novamente o
SHA completo antes do primeiro teste. Se qualquer correção for integrada, todo resultado
afetado fica obsoleto e o novo commit passa a ser o único candidato.

## 2. Escopo e congelamento funcional

### 2.1 Incluído

- identidade visual e carregamento do catálogo público;
- categorias, produtos, variantes e adicionais;
- carrinho, persistência e cálculos financeiros;
- horário, modalidade, CEP, geocodificação, zona e taxa de entrega;
- checkout, formas de pagamento, observações e mensagem do WhatsApp;
- responsividade, teclado, acessibilidade essencial e navegadores-alvo;
- desempenho, segurança pública e observabilidade;
- CI, deploy, rollback, backup e gates operacionais já aprovados.

### 2.2 Excluído

- painel administrativo;
- pedidos persistidos, pagamentos online e WhatsApp API;
- cupons, fidelidade, BI e multi-lojas;
- redesign, animações, otimizações ou conteúdo não necessários ao Go Live;
- alterações em migrations, RPCs, RLS, Storage ou Supabase sem bug bloqueante provado.

### 2.3 Regra de mudança

Toda mudança durante a RC1 deve responder afirmativamente: **“Esta correção aumenta a
confiança para o Go Live e elimina um defeito comprovado?”**

Uma correção autorizada exige branch curta, PR, CI, revisão, deploy e repetição dos casos
afetados. Ideias sem defeito reproduzível são registradas para RC2 ou versão 1.1.

## 3. Fontes de verdade e ambiente

| Item                   | Fonte de verdade                                     |
| ---------------------- | ---------------------------------------------------- |
| Código candidato       | SHA completo na `main` e futura tag imutável         |
| Qualidade automatizada | GitHub Actions — workflow `CI / Quality`             |
| Aplicação homologada   | `https://cardapiomassari.pages.dev`                  |
| Identidade em execução | `https://cardapiomassari.pages.dev/status`           |
| Contrato público       | RPC `get_public_catalog('massari')`                  |
| Conteúdo               | `catalog_version` exibida em `/status` e no catálogo |
| Disponibilidade        | Better Stack e `npm run health:check`                |
| Processo e recuperação | release process, runbook e backup strategy           |

Os testes funcionais devem usar produção em janela anônima ou perfil limpo. Dados de
homologação não devem conter informações pessoais reais. Nenhum pedido de teste deve ser
enviado à operação; a URL e a mensagem do WhatsApp são validadas antes do envio.

## 4. Papéis e registros

| Papel                        | Responsabilidade                                                      | Aceite registrado              |
| ---------------------------- | --------------------------------------------------------------------- | ------------------------------ |
| Responsável técnico          | Congelar commit, conferir CI/deploy, diagnosticar defeitos e rollback | SHA, horário e parecer técnico |
| Responsável pela homologação | Executar casos, coletar evidências e registrar resultados             | resultado por caso e evidência |
| Aprovador de negócio         | Confirmar conteúdo, taxas, pagamentos e experiência comercial         | aceite ou rejeição explícita   |

Uma pessoa pode acumular papéis no MVP, mas execução, revisão e aprovação continuam
registradas como ações distintas.

## 5. Classificação de resultado e severidade

Cada caso recebe um resultado:

- **APROVADO:** resultado observado corresponde integralmente ao esperado;
- **APROVADO COM RESSALVA:** desvio não bloqueante, com impacto, responsável e destino
  RC2/v1.1 registrados;
- **BLOQUEADO:** dependência externa ou condição impede conclusão; não conta como teste;
- **REPROVADO:** comportamento diverge do esperado.

Severidade de defeitos:

| Nível          | Definição                                                                                  | Efeito sobre RC1                      |
| -------------- | ------------------------------------------------------------------------------------------ | ------------------------------------- |
| **S0 crítico** | Segurança, segredo exposto, cobrança incorreta, perda do pedido ou indisponibilidade total | Reprova e interrompe imediatamente    |
| **S1 alto**    | Catálogo, carrinho, entrega, checkout ou WhatsApp sem alternativa segura                   | Reprova; exige correção e reteste     |
| **S2 médio**   | Defeito com alternativa segura, sem valor incorreto ou perda do pedido                     | Exige decisão técnica e de negócio    |
| **S3 baixo**   | Cosmético ou melhoria sem impacto operacional                                              | Não bloqueia; registrar para RC2/v1.1 |

Não é permitido aceitar risco S0. Risco S1 só pode ser encerrado após correção comprovada.
S2 exige aceite explícito com mitigação; S3 não autoriza mudança durante o congelamento.

## 6. Matriz mínima de navegadores e dispositivos

Executar nas versões estáveis disponíveis na data da homologação. Registrar navegador,
versão, sistema, dispositivo, viewport e tipo de rede.

| ID     | Plataforma        | Navegador       | Viewport/dispositivo                   | Cobertura obrigatória                  |
| ------ | ----------------- | --------------- | -------------------------------------- | -------------------------------------- |
| ENV-01 | Windows 11        | Chrome estável  | Desktop ≥ 1280 × 720                   | Fluxo completo, console e Lighthouse   |
| ENV-02 | Windows 11        | Edge estável    | Desktop ≥ 1280 × 720                   | Catálogo, carrinho, checkout e `wa.me` |
| ENV-03 | Windows 11        | Firefox estável | Desktop ≥ 1280 × 720                   | Catálogo, carrinho, entrega e checkout |
| ENV-04 | Android suportado | Chrome estável  | Celular real, largura 360–430 px       | Fluxo completo e abertura do WhatsApp  |
| ENV-05 | iOS suportado     | Safari estável  | iPhone real, largura 375–430 px        | Fluxo completo e abertura do WhatsApp  |
| ENV-06 | Windows 11        | Chrome estável  | Teclado, zoom 200% e 390 × 844 emulado | Acessibilidade e responsividade        |

Se Android ou iPhone real não estiver disponível, marcar o caso como **BLOQUEADO**, usar
emulação apenas como evidência provisória e impedir a aprovação final até obter evidência
real ou aceite formal do risco pelo responsável técnico e de negócio.

## 7. Dados controlados de teste

- loja: `massari`;
- CEP conhecido próximo: `23066-370`;
- número fictício: `605`;
- cliente: `Cliente Teste RC1`;
- telefone do cliente: vazio ou número claramente fictício;
- observação: `Teste RC1 — não produzir`;
- produtos: ao menos uma pizza com variante/adicional e uma bebida;
- pagamentos: PIX, dinheiro sem troco, dinheiro com troco e cartão crédito/débito;
- quantidade: 1, incremento, decremento e limite aplicável;
- horário: executar um cenário aberto e um fechado sem alterar relógio ou dados de
  produção. Se a janela aberta não estiver disponível, reagendar esse caso.

Não enviar a mensagem ao WhatsApp. Validar o destino e o texto antes da navegação final.

## 8. Checklist de pré-condições

- [ ] Escopo funcional congelado e comunicado.
- [ ] SHA completo do candidato registrado.
- [ ] `git status` limpo para o commit candidato.
- [ ] Todos os PRs incluídos estão mesclados e revisados.
- [ ] `CI / Quality` verde no SHA candidato.
- [ ] Cloudflare publicou o mesmo SHA.
- [ ] `/status` exibe o SHA, build e `catalog_version` esperados.
- [ ] Better Stack está **Up** em leitura posterior ao deploy.
- [ ] Backup e restauração da Sprint 3B.5 permanecem aprovados.
- [ ] Último deploy estável para rollback foi identificado.
- [ ] Responsável técnico, homologador e aprovador foram nomeados.
- [ ] Dispositivos, navegadores e redes da matriz estão disponíveis.
- [ ] Pasta/registro de evidências foi criado sem dados pessoais ou segredos.

Falha em uma pré-condição bloqueante impede iniciar a execução, mas não autoriza corrigir
produção diretamente.

## 9. Casos de homologação

### 9.1 Build, identidade e disponibilidade

| ID         | Procedimento                                            | Resultado esperado                                                       | Evidência                  |
| ---------- | ------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------- |
| RC1-BLD-01 | Conferir workflow associado ao SHA                      | instalação, format, lint, typecheck e build aprovados; artefato presente | URL/screenshot do workflow |
| RC1-BLD-02 | Abrir `/status` em sessão limpa                         | estado operacional, SHA candidato, build coerente e catálogo esperado    | screenshot completo        |
| RC1-BLD-03 | Conferir produção e Better Stack                        | raiz responde e monitor registra **Up** após o deploy                    | URLs, horário e screenshot |
| RC1-BLD-04 | Executar `npm run health:check` com ambiente autorizado | comando termina sem falha e sem imprimir credenciais                     | saída sanitizada           |

### 9.2 Catálogo, seleção e preços

| ID         | Procedimento                                             | Resultado esperado                                             | Evidência                                  |
| ---------- | -------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------ |
| RC1-CAT-01 | Abrir raiz em sessão anônima                             | logo, Rorenza Rough, Certia, status e categorias carregam      | screenshots mobile/desktop                 |
| RC1-CAT-02 | Conferir categorias e produtos                           | 2 categorias, 10 produtos e `catalog_version` esperada         | screenshot e contagem                      |
| RC1-CAT-03 | Abrir pizza e tentar continuar sem variante obrigatória  | avanço bloqueado com orientação clara                          | screenshot                                 |
| RC1-CAT-04 | Selecionar variante e adicionais dentro de mínimo/máximo | regras são respeitadas e limites impedem seleção inválida      | gravação curta ou sequência de screenshots |
| RC1-CAT-05 | Comparar preço unitário e total                          | base/variante/adicionais × quantidade resulta no valor exibido | memória de cálculo sem dados pessoais      |
| RC1-CAT-06 | Abrir produto sem imagem                                 | fallback estável, sem layout quebrado ou erro de console       | screenshot                                 |

### 9.3 Carrinho e persistência

| ID         | Procedimento                         | Resultado esperado                                     | Evidência    |
| ---------- | ------------------------------------ | ------------------------------------------------------ | ------------ |
| RC1-CAR-01 | Adicionar pizza configurada e bebida | itens, opções, quantidades e subtotais corretos        | screenshot   |
| RC1-CAR-02 | Aumentar e diminuir quantidade       | valores recalculam sem duplicação ou valor negativo    | antes/depois |
| RC1-CAR-03 | Editar configuração de um item       | item é atualizado e preço permanece coerente           | antes/depois |
| RC1-CAR-04 | Recarregar a página                  | carrinho da loja é restaurado com a mesma configuração | antes/depois |
| RC1-CAR-05 | Remover item e testar estado vazio   | item é removido; estado vazio é compreensível          | screenshot   |

### 9.4 Operação e entrega

| ID         | Procedimento                           | Resultado esperado                                                                   | Evidência                |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------ |
| RC1-DEL-01 | Conferir modalidade publicada          | somente modalidades habilitadas aparecem; modalidade única não mostra seletor inútil | screenshot               |
| RC1-DEL-02 | Informar CEP `23066-370`               | rua, bairro e cidade são preenchidos sem enviar número/complemento ao provedor       | screenshot sem dado real |
| RC1-DEL-03 | Calcular entrega para o CEP controlado | distância, zona, prazo, taxa e total são determinísticos e coerentes                 | screenshot e cálculo     |
| RC1-DEL-04 | Informar CEP inválido/inexistente      | mensagem segura; carrinho permanece intacto; nenhuma taxa é inventada                | screenshot               |
| RC1-DEL-05 | Validar pedido mínimo                  | checkout bloqueia abaixo do mínimo e libera ao atingir o valor                       | antes/depois             |
| RC1-DEL-06 | Testar janela fechada                  | status e próximo horário coerentes; pedido não é enviado                             | screenshot com horário   |
| RC1-DEL-07 | Testar janela aberta                   | checkout é liberado quando todas as regras são atendidas                             | screenshot com horário   |

### 9.5 Checkout, pagamento e WhatsApp

| ID         | Procedimento                                  | Resultado esperado                                                                              | Evidência                 |
| ---------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------- |
| RC1-CHK-01 | Omitir nome, número e pagamento               | mensagens por campo; dados e carrinho não são perdidos                                          | screenshot                |
| RC1-CHK-02 | Selecionar PIX                                | nenhum campo desnecessário; mensagem contém PIX                                                 | preview sanitizado        |
| RC1-CHK-03 | Selecionar dinheiro sem troco                 | mensagem informa que não precisa de troco                                                       | preview sanitizado        |
| RC1-CHK-04 | Selecionar dinheiro com troco                 | valor informado aparece uma única vez e não altera total                                        | preview sanitizado        |
| RC1-CHK-05 | Selecionar cartão crédito e débito            | subtipo obrigatório e descrição correta na mensagem                                             | previews sanitizados      |
| RC1-CHK-06 | Adicionar observação                          | observação aparece sem remover ou alterar itens                                                 | preview sanitizado        |
| RC1-CHK-07 | Comparar resumo e mensagem                    | itens, variantes, adicionais, quantidade, endereço, taxa, subtotal, total e pagamento coincidem | tabela comparativa        |
| RC1-CHK-08 | Acionar WhatsApp no desktop e celular         | `wa.me` usa número público e texto codificado correto; não enviar pedido                        | URL redigida + screenshot |
| RC1-CHK-09 | Simular ausência/falha do app quando possível | mensagem permanece disponível para copiar/tentar novamente                                      | screenshot                |

### 9.6 Segurança, privacidade e resiliência

| ID         | Procedimento                                                   | Resultado esperado                                                   | Evidência                     |
| ---------- | -------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------- |
| RC1-SEC-01 | Inspecionar resposta da raiz e `/status`                       | CSP e headers aprovados na Sprint 3B.2 presentes                     | relatório de headers          |
| RC1-SEC-02 | Percorrer fluxo e consultar console                            | nenhum erro de CSP, exceção não tratada ou erro de recurso essencial | export/screenshot do console  |
| RC1-SEC-03 | Inspecionar `/status`, HTML e mensagens                        | nenhum segredo, project ref, URL interna ou dado pessoal exposto     | checklist assinado            |
| RC1-SEC-04 | Perder conexão após catálogo/carrinho carregados               | UX previsível, pedido local preservado e recuperação após reconexão  | sequência de screenshots      |
| RC1-SEC-05 | Indisponibilidade de CEP/geocodificação em ambiente controlado | erro compreensível, sem taxa inventada e sem perda do carrinho       | evidência controlada          |
| RC1-SEC-06 | Voltar à aba e recuperar conexão                               | catálogo é revalidado conforme estratégia de consistência            | horário e versão antes/depois |

### 9.7 Responsividade e acessibilidade

| ID        | Procedimento                                             | Resultado esperado                                                           | Evidência                          |
| --------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------- |
| RC1-UX-01 | Executar matriz ENV-01 a ENV-06                          | sem corte, sobreposição, rolagem horizontal ou ação inacessível              | screenshot por ambiente            |
| RC1-UX-02 | Navegar somente por teclado                              | ordem de foco lógica, foco visível, modal fechado por Escape e sem armadilha | roteiro preenchido                 |
| RC1-UX-03 | Aplicar zoom de 200%                                     | conteúdo e ações continuam disponíveis sem perda funcional                   | screenshot                         |
| RC1-UX-04 | Conferir nomes, labels e estados                         | controles têm nome acessível; erros não dependem somente de cor              | relatório manual/Lighthouse        |
| RC1-UX-05 | Testar leitor de tela disponível em ao menos um ambiente | catálogo, seleção, carrinho e erros possuem leitura compreensível            | registro do ambiente e observações |

## 10. Lighthouse, Web Vitals e desempenho

Executar Lighthouse em Chrome estável, janela anônima, sem extensões, na raiz e em
`/status`, três vezes no perfil mobile e uma vez no desktop. Guardar HTML/JSON de cada
execução e usar a mediana mobile para a decisão.

Gates iniciais da RC1:

| Métrica            | Gate                                   |
| ------------------ | -------------------------------------- |
| Performance mobile | mediana ≥ 80 e nenhuma execução < 70   |
| Accessibility      | ≥ 90, sem achado automático crítico    |
| Best Practices     | ≥ 90                                   |
| SEO                | ≥ 90                                   |
| LCP                | ≤ 2,5 s na mediana do teste controlado |
| CLS                | ≤ 0,1                                  |
| TBT                | ≤ 300 ms no laboratório                |

O score pode variar conforme máquina e rede; por isso, registrar ambiente e usar
repetições. INP é métrica de campo e será acompanhado após tráfego real; quando houver
dados suficientes, o objetivo é INP ≤ 200 ms e LCP/CLS bons no percentil 75.

Um score abaixo do gate não autoriza otimização imediata. Primeiro registrar o achado,
reproduzir e decidir se ele representa bloqueio real do Go Live. A referência de
acessibilidade manual é WCAG 2.2 nível AA para os fluxos essenciais; Lighthouse não
substitui revisão manual.

## 11. Roteiro de smoke test da RC1

Executar após o deploy do commit candidato e novamente após qualquer correção:

1. Registrar data/hora, SHA candidato e executor.
2. Confirmar CI verde e deploy concluído para o mesmo SHA.
3. Abrir raiz e `/status` em sessão limpa.
4. Confirmar commit, build, `catalog_version`, RPC, CEP e geocodificação.
5. Confirmar Better Stack **Up** após o deploy.
6. Abrir uma pizza, validar bloqueio obrigatório e configurar variante/adicional válido.
7. Adicionar pizza e bebida; alterar quantidade; validar subtotal.
8. Recarregar e confirmar persistência; editar e remover item.
9. Informar CEP controlado; confirmar endereço, distância, zona, taxa e total.
10. Validar bloqueios de horário e pedido mínimo.
11. Em janela aberta, preencher cliente fictício e executar PIX, dinheiro/troco e cartão.
12. Comparar resumo com a mensagem do WhatsApp; abrir `wa.me` sem enviar.
13. Confirmar alternativa de copiar mensagem quando aplicável.
14. Verificar console, CSP, recursos e ausência de segredo.
15. Executar `npm run health:check` e registrar saída sanitizada.
16. Registrar resultado final, defeitos e evidências vinculadas.

## 12. Evidências obrigatórias

Organizar evidências por execução, fora do repositório quando contiverem dados de teste
ou exportações extensas:

```text
RC1-YYYYMMDD-HHMM-BRT/
├── manifest.md
├── environment-matrix.md
├── checklist.md
├── screenshots/
├── lighthouse/
├── console/
├── network-headers/
└── defects.md
```

O manifesto deve registrar:

- SHA completo, tag candidata (quando criada), build e `catalog_version`;
- URLs públicas testadas;
- data/hora e timezone;
- executor, revisor e aprovador;
- navegador, versão, sistema, viewport/dispositivo e rede;
- IDs executados, resultado, duração e evidência relativa;
- CI, Cloudflare, Better Stack e health check;
- Lighthouse bruto, não apenas screenshot da pontuação;
- defeitos, severidade, decisão e retestes;
- riscos aceitos com responsável e justificativa;
- conclusão recomendada: aprovar, rejeitar ou manter bloqueada.

Redigir nomes, telefones, endereços reais, tokens, chaves, headers de autorização,
project refs e respostas internas. Screenshots devem mostrar apenas o necessário.

## 13. Critérios objetivos de aprovação e reprovação

### 13.1 Aprovar a RC1 somente quando

- [ ] todas as pré-condições da seção 8 estão aprovadas;
- [ ] todos os casos obrigatórios foram executados em seu ambiente previsto;
- [ ] não existe resultado **BLOQUEADO** sem aceite formal permitido;
- [ ] não existe defeito S0 ou S1 aberto;
- [ ] todo S2 possui mitigação, responsável e aceite técnico/de negócio;
- [ ] CI, deploy, `/status`, health check e Better Stack estão aprovados;
- [ ] catálogo, carrinho, entrega, checkout e WhatsApp passaram ponta a ponta;
- [ ] totais e mensagem final coincidem em todos os pagamentos;
- [ ] matriz mínima desktop e dispositivos reais foi concluída;
- [ ] Lighthouse e acessibilidade atendem aos gates ou possuem decisão formal não
      bloqueante fundamentada;
- [ ] nenhum segredo ou dado pessoal foi exposto;
- [ ] backup, restore, rollback e runbook permanecem válidos;
- [ ] evidências estão completas, revisadas e vinculadas ao SHA exato;
- [ ] responsável técnico e aprovador de negócio deram aceite explícito.

Após aprovação, criar a tag imutável `v1.0.0-rc.1` no SHA homologado. Não mover a tag.

### 13.2 Reprovar ou interromper quando

- SHA, build ou catálogo em produção divergir do candidato;
- algum check obrigatório for ignorado ou falhar;
- houver valor, taxa, total ou mensagem divergente;
- catálogo, carrinho, entrega, checkout ou WhatsApp não tiver alternativa segura;
- houver erro de segurança alto/crítico, segredo ou dado pessoal exposto;
- teste obrigatório não puder ser executado e o risco não puder ser formalmente aceito;
- evidência não identificar ambiente, horário e commit;
- uma correção for aplicada sem PR, CI e repetição dos testes afetados.

Uma reprovação não recebe tag RC. Corrigir apenas o defeito comprovado, produzir novo
SHA, repetir os gates afetados e, se necessário, nomear a próxima candidata `rc.2`.

## 14. Modelo de registro por caso

```text
ID:
Título:
Data/hora (America/Sao_Paulo):
Commit:
Ambiente (ENV-ID):
Executor:

Pré-condições:
Passos executados:
Resultado esperado:
Resultado observado:
Resultado: APROVADO | APROVADO COM RESSALVA | BLOQUEADO | REPROVADO
Defeito/severidade (se houver):
Evidência:
Observações:
```

## 15. Modelo de decisão formal da RC1

```text
Release candidata: v1.0.0-rc.1
Commit homologado:
Catalog version:
Período de homologação:

Casos aprovados:
Casos com ressalva:
Casos bloqueados:
Casos reprovados:
Defeitos S0/S1 abertos:
Riscos S2 aceitos:

CI:
Cloudflare:
/status:
Better Stack:
Health check:
Lighthouse:
Cross-browser:
Android real:
iPhone real:
Backup/restore:
Rollback/runbook:

Parecer técnico: APROVAR | REJEITAR
Responsável técnico / data:

Aceite de negócio: APROVAR | REJEITAR
Aprovador de negócio / data:

Decisão final: RC1 APROVADA | RC1 REPROVADA | RC1 BLOQUEADA
Pendências destinadas a RC2/v1.1:
```

## 16. Referências

- [Processo de release](./release-process.md)
- [Runbook operacional](./runbook.md)
- [Estratégia de backup](./backup-strategy.md)
- [Diagnóstico de disponibilidade](./availability-diagnostics.md)
- [Primeiro teste de restauração](./restore-tests/2026-08-02-initial-restore-validation.md)
- [ADR-001 — Stack](../adr/ADR-001-stack.md)
- [ADR-004 — Segurança do catálogo público](../adr/ADR-004-public-catalog-security.md)
- [ADR-010 — Horários comerciais](../adr/ADR-010-business-hours.md)
- [ADR-011 — Zonas de entrega](../adr/ADR-011-delivery-zones.md)
- [ADR-012 — Contrato do catálogo público](../adr/ADR-012-public-catalog-contract.md)
- [ADR-013 — Acesso público aos dados](../adr/ADR-013-public-data-access.md)
- [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/)
- [Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds)
- [Lighthouse documentation](https://developer.chrome.com/docs/lighthouse/)
