# Relatório de Homologação — RC1

Data da execução: 2 de agosto de 2026  
Executor: Codex, com validação no ambiente publicado  
Commit candidato: `a6a6343ffdc47007646e6d5236a85c253e7f3c59`  
URL: `https://cardapiomassari.pages.dev/`  
Plano: `docs/operations/rc1-homologation-plan.md`

Atualização da Sprint 4.4: commit candidato `6cfc84fd972b662973222972fa76ec2380ba37af`,
PR #5 e preview isolada do Cloudflare. Os gates de performance foram reexecutados em
build equivalente ao publicado, com as variáveis públicas de produção mantidas apenas
na memória do processo local.

## 1. Decisão executiva

**Recomendação: RC1 reprovada nesta rodada de homologação.**

A reprovação não decorre de defeito S0 ou S1. Nenhum defeito bloqueante ou crítico foi
encontrado. A decisão decorre de evidências obrigatórias ainda incompletas e de dois
gates de desempenho fora do limite documental:

- LCP mobile da raiz com mediana de aproximadamente 3,18 s, acima do gate de 2,5 s;
- CLS desktop da raiz de 0,306, acima do gate de 0,1;
- checkout em janela aberta não executado porque a loja estava fechada durante o teste;
- matriz real de Edge, Firefox, Android e iOS não executada nesta estação;
- cenários offline/reconexão e leitor de tela não executados;
- estado do monitor Better Stack não pôde ser verificado porque a sessão disponível não
  estava autenticada.

O candidato permaneceu estável durante os testes executados. Catálogo, carrinho,
persistência, cálculo de entrega, tratamento de CEP inválido, status operacional,
headers, console e funções puras do checkout responderam de forma coerente.

## 2. Resumo quantitativo

| Resultado                 | Quantidade |
| ------------------------- | ---------: |
| Aprovado                  |         15 |
| Aprovado com ressalva     |         13 |
| Bloqueado/não executado   |         14 |
| Reprovado por defeito     |          0 |
| Total de casos planejados |         42 |

"Aprovado com ressalva" indica validação parcial ou por camada de domínio, sem toda a
evidência manual/multiplataforma exigida pelo plano. "Bloqueado" indica precondição ou
ambiente indisponível; não equivale a defeito do produto.

## 3. Identidade, build e disponibilidade

- O workflow `CI #11` do GitHub está verde para o SHA `a6a6343`, com duração de 39 s.
- `/status` reportou estado **Operacional**, commit `a6a6343`, build de 2 de agosto de
  2026 às 16:38 e `catalog_version` 52.
- O health check terminou com `frontend: operational`,
  `externalAddressServices: operational` e `status: operational`.
- Lint e typecheck passaram localmente.
- O build de produção passou: 1.888 módulos, JavaScript de 579,82 kB bruto e
  165,78 kB gzip.
- O `format:check` local acusou finais de linha divergentes em 11 arquivos no checkout
  Windows, sem alterações registradas pelo Git; o CI Linux do mesmo SHA está verde.
- O estado **Up** do Better Stack não foi comprovado nesta sessão.

## 4. Resultados por caso

| Caso       | Resultado | Evidência/observação                                                                               |
| ---------- | --------- | -------------------------------------------------------------------------------------------------- |
| RC1-BLD-01 | Aprovado  | CI #11 verde no GitHub para `a6a6343`; artefato do workflow previsto pelo pipeline.                |
| RC1-BLD-02 | Aprovado  | `/status` operacional; SHA, build e catálogo 52 coerentes.                                         |
| RC1-BLD-03 | Bloqueado | Raiz respondeu 200; painel Better Stack sem sessão autenticada.                                    |
| RC1-BLD-04 | Aprovado  | Health check operacional e sem credenciais na saída.                                               |
| RC1-CAT-01 | Ressalva  | Logo, status e categorias renderizados; validação visual multiplataforma pendente.                 |
| RC1-CAT-02 | Aprovado  | 2 categorias, 10 produtos e versão 52.                                                             |
| RC1-CAT-03 | Bloqueado | Estado sem variante observado, mas tentativa/erro visual não registrada antes da seleção.          |
| RC1-CAT-04 | Ressalva  | Variante e dois adicionais selecionados; limite máximo completo não exercitado.                    |
| RC1-CAT-05 | Aprovado  | (R$ 34,99 + R$ 5,00 + R$ 4,00) × 2 = R$ 87,98.                                                     |
| RC1-CAT-06 | Aprovado  | Fallback textual dos produtos sem imagem estável e sem erro de console.                            |
| RC1-CAR-01 | Aprovado  | Pizza configurada e bebida no carrinho; subtotal R$ 99,98.                                         |
| RC1-CAR-02 | Ressalva  | Quantidade da seleção recalculada; ciclo completo dentro do carrinho pendente.                     |
| RC1-CAR-03 | Bloqueado | Edição de configuração do item não executada.                                                      |
| RC1-CAR-04 | Aprovado  | Recarregamento restaurou três unidades e as configurações escolhidas.                              |
| RC1-CAR-05 | Bloqueado | Remoção até o estado vazio não executada para preservar a sequência de teste.                      |
| RC1-DEL-01 | Aprovado  | Somente entrega publicada; seletor desnecessário não aparece.                                      |
| RC1-DEL-02 | Aprovado  | CEP controlado retornou Rua Perico, Cosmos e Rio de Janeiro.                                       |
| RC1-DEL-03 | Aprovado  | 0,0 km, taxa R$ 3, prazo 30–45 min e total coerente.                                               |
| RC1-DEL-04 | Aprovado  | CEP `00000-000` mostrou erro seguro, manteve o carrinho e não inventou taxa.                       |
| RC1-DEL-05 | Bloqueado | Pedido mínimo não foi isolado em cenário abaixo/acima do limite.                                   |
| RC1-DEL-06 | Aprovado  | Fechado agora, próximo horário às 21:00 e botão de avanço bloqueado.                               |
| RC1-DEL-07 | Bloqueado | Janela aberta indisponível no horário da execução.                                                 |
| RC1-CHK-01 | Ressalva  | Validação pura confirmou erros de nome, número e pagamento; UI bloqueada pelo horário.             |
| RC1-CHK-02 | Ressalva  | Mensagem PIX validada na função de domínio; UI aberta pendente.                                    |
| RC1-CHK-03 | Ressalva  | Dinheiro sem troco validado na função de domínio; UI aberta pendente.                              |
| RC1-CHK-04 | Ressalva  | Dinheiro com troco validado na função de domínio; UI aberta pendente.                              |
| RC1-CHK-05 | Ressalva  | Crédito e débito validados na função de domínio; UI aberta pendente.                               |
| RC1-CHK-06 | Ressalva  | Observação preservada na mensagem; UI aberta pendente.                                             |
| RC1-CHK-07 | Ressalva  | Endereço, itens, subtotal, taxa e total coerentes no teste de domínio.                             |
| RC1-CHK-08 | Ressalva  | URL `wa.me` normalizada e codificada; abertura real não executada.                                 |
| RC1-CHK-09 | Bloqueado | Fallback por ausência do aplicativo não simulado.                                                  |
| RC1-SEC-01 | Aprovado  | CSP, COOP, CORP, Permissions Policy, Referrer Policy, nosniff e DENY presentes.                    |
| RC1-SEC-02 | Aprovado  | Console da raiz e `/status` sem warnings ou erros capturados.                                      |
| RC1-SEC-03 | Ressalva  | `/status` não expõe segredo; project ref público aparece na CSP, necessário às origens permitidas. |
| RC1-SEC-04 | Bloqueado | Perda de conexão não simulada.                                                                     |
| RC1-SEC-05 | Bloqueado | Falha forçada dos provedores externos não simulada; CEP inexistente foi validado.                  |
| RC1-SEC-06 | Bloqueado | Reconexão e retorno à aba não instrumentados.                                                      |
| RC1-UX-01  | Bloqueado | Chrome desktop validado; matriz completa de navegadores/dispositivos pendente.                     |
| RC1-UX-02  | Bloqueado | Roteiro integral somente por teclado não concluído.                                                |
| RC1-UX-03  | Bloqueado | Zoom 200% não concluído.                                                                           |
| RC1-UX-04  | Ressalva  | Lighthouse Accessibility 100 e nomes acessíveis observados; revisão manual incompleta.             |
| RC1-UX-05  | Bloqueado | Leitor de tela real não executado.                                                                 |

## 5. Lighthouse

Os relatórios HTML e JSON estão em `work/rc1-homologation-20260802/lighthouse/` e
permanecem fora do versionamento.

| Página/execução | Perf. | Acess. | Boas práticas | SEO |      LCP |   CLS |   TBT |
| --------------- | ----: | -----: | ------------: | --: | -------: | ----: | ----: |
| Raiz mobile 1   |    88 |    100 |            96 |  92 | 3.369 ms | 0,087 | 60 ms |
| Raiz mobile 2   |    90 |    100 |            96 |  92 | 3.026 ms | 0,087 | 92 ms |
| Raiz mobile 3   |    91 |    100 |            96 |  92 | 3.175 ms | 0,019 | 73 ms |
| Raiz desktop    |    84 |    100 |            96 |  92 |   748 ms | 0,306 |  0 ms |
| Status mobile 1 |    91 |    100 |            96 |  91 | 2.948 ms | 0,022 | 44 ms |
| Status mobile 2 |    95 |    100 |            96 |  91 | 2.449 ms | 0,022 | 26 ms |
| Status mobile 3 |    97 |    100 |            96 |  91 | 2.133 ms | 0,022 | 28 ms |
| Status desktop  |    99 |    100 |            96 |  91 |   840 ms | 0,036 |  0 ms |

Medianas mobile:

- raiz: Performance 90, LCP 3.175 ms, CLS 0,087 e TBT 73 ms;
- `/status`: Performance 95, LCP 2.449 ms, CLS 0,022 e TBT 28 ms.

O Lighthouse gerou os relatórios corretamente, mas encerrou cada execução com um erro
de limpeza de diretório temporário do Windows (`EPERM`). O conteúdo JSON/HTML foi
persistido e validado; esse erro é ambiental e posterior à coleta.

## 6. Defeitos e achados

| ID          | Severidade | Achado                                                                      | Decisão                                                          |
| ----------- | ---------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| RC1-FND-001 | S2         | LCP mobile mediano da raiz de 3,18 s, acima de 2,5 s.                       | Reproduzir e analisar antes da aprovação final.                  |
| RC1-FND-002 | S2         | CLS desktop da raiz de 0,306, acima de 0,1.                                 | Investigar elemento causador e reexecutar desktop.               |
| RC1-FND-003 | S3         | `format:check` local diverge do CI por finais de linha do checkout Windows. | Documentar ambiente; CI verde continua sendo a fonte de verdade. |

Nenhum S0 ou S1 foi encontrado. Nenhuma correção foi realizada.

## 7. Evidências locais

- `work/rc1-homologation-20260802/lighthouse/*.report.html`
- `work/rc1-homologation-20260802/lighthouse/*.report.json`
- workflow CI #11: `https://github.com/massarimassas/cardapiomassari/actions/runs/30763808210`
- produção: `https://cardapiomassari.pages.dev/`
- status: `https://cardapiomassari.pages.dev/status`

## 8. Condições para nova decisão

1. Reexecutar DEL-07 e CHK-01 a CHK-09 durante uma janela aberta, sem enviar pedido.
2. Executar Edge, Firefox, Android Chrome e iOS Safari em dispositivos/ambientes reais.
3. Executar offline/reconexão, teclado, zoom 200% e ao menos um leitor de tela.
4. Confirmar Better Stack **Up** em sessão autenticada.
5. Reproduzir e decidir RC1-FND-001 e RC1-FND-002; corrigir apenas se forem aceitos como
   bloqueadores do Go Live.
6. Completar os casos de carrinho e limites de modificadores que ficaram parciais.

Até o fechamento dessas evidências, o candidato não deve receber aprovação formal de
RC1 nem autorização de Go Live.

## 9. Atualização — Sprint 4.4

Foram aplicadas exclusivamente as três correções P0 aprovadas na investigação:

1. preload e prioridade alta para o logo no documento inicial;
2. dimensões intrínsecas no logo;
3. substituição da tela centralizada de espera por um skeleton que preserva as regiões
   estruturais do catálogo.

Não houve alteração de arquitetura, Supabase, Cloudflare, migrations, contratos
públicos, regras comerciais ou funcionalidades.

### 9.1 Validação de qualidade

- format: aprovado;
- lint: aprovado;
- typecheck: aprovado;
- build: aprovado;
- preview Cloudflare da PR #5: publicada com sucesso;
- CI da PR #5: acionado; resultado final permanece como gate da revisão.

### 9.2 Lighthouse após as correções

| Execução  | Performance |      LCP |   CLS |      FCP |   TBT |
| --------- | ----------: | -------: | ----: | -------: | ----: |
| Mobile 1  |          95 | 2.412 ms | 0,035 | 2.405 ms | 10 ms |
| Mobile 2  |          95 | 2.406 ms | 0,035 | 2.404 ms | 10 ms |
| Mobile 3  |          95 | 2.409 ms | 0,035 | 2.404 ms | 14 ms |
| Desktop 1 |         100 |   525 ms | 0,002 |   484 ms |  0 ms |
| Desktop 2 |         100 |   525 ms | 0,002 |   524 ms |  0 ms |
| Desktop 3 |         100 |   655 ms | 0,002 |   484 ms |  0 ms |

Medianas após as correções:

- mobile: Performance 95, LCP 2.409 ms, CLS 0,035 e TBT 10 ms;
- desktop: Performance 100, LCP 525 ms, CLS 0,002 e TBT 0 ms.

| Gate        |    Antes | Depois (mediana aplicável) |     Limite | Resultado |
| ----------- | -------: | -------------------------: | ---------: | --------- |
| LCP mobile  | 3.175 ms |                   2.409 ms | ≤ 2.500 ms | Aprovado  |
| CLS desktop |    0,306 |                      0,002 |      ≤ 0,1 | Aprovado  |

O Lighthouse persistiu relatórios JSON e HTML válidos em todas as seis execuções. O
Windows continuou emitindo `EPERM` apenas ao limpar o diretório temporário depois da
coleta; as métricas não possuem `runtimeError`.

### 9.3 Decisão da Sprint 4.4

- `RC1-FND-001`: **corrigido e gate aprovado**;
- `RC1-FND-002`: **corrigido e gate aprovado**;
- recomendação: **avançar para a Sprint 4.5 — re-homologação dos cenários pendentes**;
- a RC1 ainda não recebe aprovação formal enquanto as demais evidências da rodada 1
  permanecerem incompletas.
