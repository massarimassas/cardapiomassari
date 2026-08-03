# Investigação de Performance — RC1

Data: 2 de agosto de 2026  
Commit investigado: `a6a6343ffdc47007646e6d5236a85c253e7f3c59`  
Ambiente: `https://cardapiomassari.pages.dev/`  
Escopo: diagnóstico dos achados `RC1-FND-001` e `RC1-FND-002`  
Estado do produto durante a investigação: **inalterado**

## 1. Conclusão executiva

Os dois achados S2 são reproduzíveis e têm causa predominantemente estrutural no
carregamento inicial da interface. Eles não são explicados apenas por variabilidade da
rede ou do Lighthouse.

- **LCP mobile:** o elemento é o SVG do logo Massari. O navegador só descobre o arquivo
  depois que o bundle React executa, a RPC pública termina e o cabeçalho é montado. O
  atraso antes do download representa 62–70% do LCP simulado.
- **CLS desktop:** o deslocamento dominante ocorre quando a tela centralizada de loading,
  com `min-height: 100vh`, é substituída pelo catálogo completo. O mesmo CLS de 0,3057 e
  o mesmo deslocamento principal de 0,3019 ocorreram em três execuções desktop.

Fontes web, Cloudflare Analytics e tempo de transferência do SVG não são as causas
principais. A fonte Rorenza gera apenas um deslocamento residual. O SVG sem dimensões
HTML explícitas é um problema secundário e deve ser corrigido junto com a estabilização
do layout.

## 2. Evidências analisadas

Foram analisados todos os relatórios originais em
`work/rc1-homologation-20260802/lighthouse/`:

- três execuções mobile e uma desktop da raiz;
- três execuções mobile e uma desktop de `/status`;
- auditorias de LCP, layout shifts, rede, cadeia crítica, fontes, imagens sem dimensões,
  JavaScript não utilizado, main thread e recursos bloqueantes.

Para confirmar a estabilidade do CLS, foram produzidas duas execuções desktop
diagnósticas adicionais:

- `root-desktop-2.report.html/json`;
- `root-desktop-3.report.html/json`.

O Lighthouse gerou evidências válidas, embora o launcher encerrasse com `EPERM` ao
limpar seu diretório temporário no Windows depois de salvar cada relatório. Esse erro é
posterior à coleta e não afeta os valores registrados.

## 3. Investigação do LCP mobile

### 3.1 Elemento LCP

O mesmo elemento foi identificado nas três execuções mobile e nas três execuções
desktop:

```text
div.container
  > div.store-hero__brand
  > div.store-hero__identity
  > img.store-hero__logo
```

Recurso:

```text
/assets/massari/Logo_Massari_Verde.svg
```

Dimensão renderizada no perfil mobile: 288 × 72 px.  
Dimensão renderizada no desktop original: 336 × 84 px.

### 3.2 Repetibilidade

| Execução |      LCP | TTFB simulado | Atraso antes do download | Download | Atraso de renderização |
| -------- | -------: | ------------: | -----------------------: | -------: | ---------------------: |
| Mobile 1 | 3.369 ms |        635 ms |                 2.345 ms |   110 ms |                 279 ms |
| Mobile 2 | 3.026 ms |        626 ms |                 2.008 ms |    77 ms |                 315 ms |
| Mobile 3 | 3.175 ms |        625 ms |                 1.953 ms |   107 ms |                 490 ms |

Mediana: **3.175 ms**. O tempo de transferência é pequeno; o problema está no momento
em que a requisição começa.

### 3.3 Linha do tempo observada

Na execução mobile 2:

| Evento                               | Instante aproximado após navegação |
| ------------------------------------ | ---------------------------------: |
| JavaScript principal inicia          |                              93 ms |
| JavaScript principal termina na rede |                             285 ms |
| Preflight da RPC inicia              |                             358 ms |
| RPC inicia                           |                             425 ms |
| RPC termina                          |                             850 ms |
| Requisição do logo inicia            |                             879 ms |
| Requisição do logo termina           |                             905 ms |

O logo começa a ser requisitado somente 29 ms depois do término da RPC. Isso confirma o
encadeamento:

```text
HTML vazio (#root)
  → bundle React
  → useCatalog()
  → RPC get_public_catalog
  → renderização de StoreHeader
  → descoberta do <img>
  → download do logo
  → LCP
```

### 3.4 Auditorias correlacionadas

O Lighthouse registrou para o logo:

- `requestDiscoverable: false` — ausente do documento inicial;
- `priorityHinted: false` — sem `fetchpriority="high"`;
- `eagerlyLoaded: true` — não existe lazy loading no logo;
- auditoria `unsized-images` — o `<img>` não possui `width` e `height` HTML;
- CSS render-blocking de aproximadamente 6 kB;
- aproximadamente 103–104 KiB de JavaScript potencialmente não utilizado, com economia
  estimada de 450–750 ms no perfil mobile.

O CSS e o JavaScript influenciam o caminho, mas não explicam sozinhos o atraso. A causa
primária é o logo ser descoberto somente após o resultado da RPC.

### 3.5 Causa raiz do LCP

**Causa raiz confirmada:** descoberta tardia do recurso LCP por renderização cliente
condicionada à consulta do catálogo.

**Componente ambiental:** o throttling simulado do Lighthouse amplia a duração, mas não
cria o encadeamento. O mesmo elemento e o mesmo padrão apareceram em três execuções.
Portanto, o achado não deve ser descartado como mero ruído de medição.

## 4. Investigação do CLS desktop

### 4.1 Repetibilidade

Foram realizadas duas repetições adicionais sem alteração do produto:

| Execução  | Performance |      LCP |    CLS | Maior deslocamento | Eventos |
| --------- | ----------: | -------: | -----: | -----------------: | ------: |
| Desktop 1 |          84 |   748 ms | 0,3057 |             0,3019 |       3 |
| Desktop 2 |          78 | 1.676 ms | 0,3057 |             0,3019 |       3 |
| Desktop 3 |          84 |   745 ms | 0,3057 |             0,3019 |       3 |

A igualdade dos valores em três execuções confirma comportamento determinístico.

### 4.2 Fontes de deslocamento

| Fonte                                   | Score observado | Participação aproximada |
| --------------------------------------- | --------------: | ----------------------: |
| `<main>` completo após o carregamento   |        0,301873 |            98,7% do CLS |
| Bloco de marca do cabeçalho             |        0,003796 |             1,2% do CLS |
| Botão do carrinho após Rorenza carregar |        0,000049 |             desprezível |

O estado pendente retorna outro `<main>`:

```tsx
<main className="app-state">
  <span className="loading-mark" />
  <p>Preparando o cardápio...</p>
</main>
```

`app-state` ocupa no mínimo toda a viewport e centraliza o conteúdo. Quando a RPC
termina, esse nó é substituído pelo `<main>` com cabeçalho, navegação, catálogo e rodapé.
O Lighthouse identifica essa substituição como o deslocamento dominante.

### 4.3 Hipóteses avaliadas

#### Imagens sem dimensões

O logo é marcado por `unsized-images`. O SVG possui `viewBox="0 0 1920 480.08"`, mas o
`<img>` não declara `width` e `height`; o CSS usa largura responsiva e `height: auto`.
Isso pode afetar a reserva antecipada de proporção, porém não explica o score de 0,3019
atribuído ao `<main>` completo.

#### Fontes web

Rorenza e Certia usam `font-display: swap`. A auditoria `font-display-insight` passa sem
economia estimada. Rorenza aparece como causa de um shift de aproximadamente 0,00005.
É contribuição real, mas irrelevante para o gate.

#### Hidratação React

Não existe hidratação SSR: o `index.html` contém apenas `<div id="root"></div>`. O
fenômeno correto é substituição entre duas renderizações cliente condicionais, não
divergência de hidratação.

#### Conteúdo assíncrono

É a causa principal. O catálogo inteiro só entra no fluxo do documento após a RPC.

#### Imagens de produtos

O catálogo atual utiliza fallbacks dimensionados nos cards. Não foram identificadas como
fonte relevante do CLS desta execução.

### 4.4 Causa raiz do CLS

**Causa raiz confirmada:** layout de loading incompatível com a geometria do conteúdo
final, seguido de substituição integral após a RPC.

**Causas secundárias:** ausência de dimensões HTML no logo e troca residual da fonte
Rorenza.

**Conclusão ambiental:** o achado não é ruído. O valor idêntico em três execuções
desktop torna improvável uma causa exclusivamente externa.

## 5. Cadeia crítica de carregamento

A cadeia relevante da raiz é:

```text
Documento HTML
├── CSS (aprox. 6 kB transferidos)
│   ├── Certia (aprox. 16 kB)
│   └── Rorenza (aprox. 28 kB)
├── JavaScript (aprox. 166 kB transferidos / 580 kB descomprimidos)
│   └── RPC pública (inclui preflight)
│       └── montagem do cabeçalho
│           └── logo SVG (aprox. 4 kB transferidos)
└── Cloudflare Analytics (não identificado como gargalo relevante)
```

O maior ganho direto está em quebrar a dependência **RPC → descoberta do logo** e em
estabilizar a geometria entre loading e catálogo.

## 6. Correções possíveis

| Prioridade               | Correção possível                                                                        | Benefício esperado                                                                                       | Risco                    | Esforço     |
| ------------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------ | ----------- |
| P0                       | Precarregar o logo no HTML inicial e indicar alta prioridade                             | Antecipar a requisição em cerca de 0,5–0,9 s observados; atacar diretamente o maior componente do atraso | Baixo                    | Baixo       |
| P0                       | Declarar `width` e `height` intrínsecos no logo, mantendo CSS responsivo                 | Reservar proporção, remover `unsized-images` e reduzir shift secundário                                  | Baixo                    | Muito baixo |
| P0                       | Tornar o estado de loading geometricamente estável em relação ao conteúdo final          | Remover o shift dominante de 0,3019                                                                      | Médio                    | Médio       |
| P1                       | Precarregar seletivamente a fonte Rorenza                                                | Reduzir troca visual residual e antecipar branding                                                       | Baixo                    | Baixo       |
| P1                       | Separar do bundle inicial código de checkout/cart que não é necessário ao primeiro paint | Economia potencial indicada de 450–750 ms e cerca de 104 KiB não utilizados                              | Médio                    | Médio/alto  |
| P2                       | Adicionar preconnect para Supabase e medir novamente                                     | Pode reduzir parte da conexão/preflight da RPC                                                           | Baixo                    | Baixo       |
| Não recomendado para RC1 | SSR/pré-renderização completa do catálogo                                                | Grande redução estrutural de FCP/LCP                                                                     | Alto; altera arquitetura | Alto        |

### Observação sobre o loading estável

As opções de menor risco são:

1. manter uma casca permanente de página e trocar apenas conteúdo interno por skeletons
   com dimensões reservadas; ou
2. usar um indicador de loading fora do fluxo e reservar explicitamente as regiões do
   cabeçalho/navegação/conteúdo.

A primeira opção oferece a UX mais previsível. A segunda pode ser menor, mas deve ser
medida para evitar apenas ocultar o deslocamento em vez de estabilizar o layout.

## 7. Recomendação para a Sprint 4.4

Devem entrar na Sprint 4.4, caso aprovadas:

1. preload do logo no documento inicial, com prioridade alta;
2. dimensões intrínsecas explícitas no `<img>` do logo;
3. estado de loading com geometria estável, preservando as regiões principais até a RPC
   terminar;
4. reexecução de três Lighthouse mobile e três desktop na raiz;
5. comparação antes/depois de LCP, CLS e das auditorias de descoberta do LCP e imagens
   sem dimensões.

Não devem entrar inicialmente:

- code splitting amplo;
- SSR ou alteração arquitetural;
- troca das fontes da marca;
- mudanças no Supabase, RPC, Cloudflare ou estratégia de cache;
- otimizações cosméticas sem relação comprovada com os gates.

Se as três correções P0 não forem suficientes para LCP ≤ 2,5 s e CLS ≤ 0,1, o próximo
passo deve ser medir separação seletiva do bundle antes de autorizar refatoração mais
ampla.

## 8. Decisão diagnóstica

- `RC1-FND-001` permanece **S2 confirmado**.
- `RC1-FND-002` permanece **S2 confirmado**.
- Nenhuma correção foi aplicada.
- Nenhum arquivo funcional, migration, contrato, configuração ou ambiente foi alterado.
- A Sprint 4.4 deve aguardar aprovação explícita das correções recomendadas.

## 9. Resultado da Sprint 4.4

As três intervenções P0 foram aprovadas e implementadas no commit
`6cfc84fd972b662973222972fa76ec2380ba37af`, sem ampliar o escopo:

- preload do SVG do logo no HTML inicial com `fetchpriority="high"`;
- prioridade alta e dimensões intrínsecas nas duas renderizações do logo;
- skeleton estrutural durante a consulta inicial, preservando cabeçalho, navegação e
  área do catálogo.

Foram executadas três medições mobile e três desktop em build de produção local com a
mesma configuração pública do frontend publicado. A preview do Cloudflare da PR #5
também foi criada com sucesso; como o ambiente de preview não possui as variáveis Vite
de produção, as métricas foram coletadas no artefato local equivalente, sem gravar as
credenciais públicas em arquivo.

| Perfil  |    LCP 1 |    LCP 2 |    LCP 3 | Mediana LCP | CLS 1 | CLS 2 | CLS 3 | Mediana CLS |
| ------- | -------: | -------: | -------: | ----------: | ----: | ----: | ----: | ----------: |
| Mobile  | 2.412 ms | 2.406 ms | 2.409 ms |    2.409 ms | 0,035 | 0,035 | 0,035 |       0,035 |
| Desktop |   525 ms |   525 ms |   655 ms |      525 ms | 0,002 | 0,002 | 0,002 |       0,002 |

### 9.1 Comparação antes/depois

- LCP mobile mediano: 3.175 ms → 2.409 ms, redução de aproximadamente 24%;
- CLS desktop: 0,3057 → 0,0021, redução superior a 99%;
- Performance mobile mediana: 90 → 95;
- Performance desktop: 84 → 100.

### 9.2 Conclusão

As causas raiz diagnosticadas foram confirmadas pelo resultado das correções. Os dois
gates passaram com estabilidade nas três repetições:

- `RC1-FND-001`: **resolvido** — LCP mobile ≤ 2,5 s;
- `RC1-FND-002`: **resolvido** — CLS desktop ≤ 0,1.

Não é necessário autorizar SSR, code splitting amplo ou qualquer mudança arquitetural
para esses achados. A recomendação objetiva é encerrar a Sprint 4.4 após revisão e
seguir para a re-homologação, sem fazer merge antes da aprovação.
