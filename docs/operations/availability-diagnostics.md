# Diagnóstico inicial de indisponibilidade

Este procedimento cobre a observabilidade essencial do Massari sem revelar credenciais, URLs internas ou identificadores do Supabase.

## 1. Confirmar o impacto

1. Abrir `https://cardapiomassari.pages.dev` em uma janela anônima.
2. Abrir `https://cardapiomassari.pages.dev/status`.
3. Registrar o horário, o commit exibido e a versão do catálogo.
4. Confirmar se a falha afeta o frontend inteiro, apenas o catálogo, mídia ou cálculo de entrega.

## 2. Executar o health check

Na raiz do repositório:

```bash
npm run health:check
```

Para incluir a RPC pública, fornecer as credenciais públicas somente pelo ambiente do terminal:

```text
HEALTHCHECK_SUPABASE_URL
HEALTHCHECK_SUPABASE_KEY
HEALTHCHECK_STORE_SLUG
```

O script não imprime esses valores.

## 3. Interpretar o resultado

- **Frontend indisponível:** verificar o último deploy do Cloudflare Pages, DNS e certificado.
- **Catálogo indisponível:** verificar status do Supabase, logs da RPC e se a loja continua publicada.
- **Mídia indisponível:** verificar o bucket `catalog-media` e suas policies.
- **Consulta de CEP indisponível:** confirmar BrasilAPI antes de alterar código.
- **Geocodificação indisponível:** confirmar Nominatim/OpenStreetMap e seus limites de uso.
- **Fluxo de pedido degradado:** validar categorias, produtos, modalidade e WhatsApp no contrato público.

## 4. Falha após deploy

1. Não aplicar migrations ou alterar produção durante o diagnóstico inicial.
2. Comparar o commit de `/status` com o commit esperado no GitHub.
3. Consultar o resultado do CI associado ao deploy.
4. Se o problema começou após a publicação, usar o rollback do Cloudflare Pages para o último deploy aprovado.
5. Executar novamente o health check e um smoke test do fluxo público.

## 5. Escalonamento

Registrar:

- início e fim do incidente;
- componente afetado;
- commit e versão do catálogo;
- ação de recuperação;
- necessidade de correção definitiva.

Nunca copiar tokens, chaves, headers de autorização ou respostas completas contendo dados internos para relatórios de incidente.
