# Roadmap Massari

## Agora

- Manter o cardápio simples, rápido e focado em pedido via WhatsApp.
- Evitar login e cadastro para o cliente.
- Evoluir a área administrativa para persistência real em banco quando o provedor for definido.
- Usar `index.html` como arquivo principal para deploy no Netlify.
- Manter fontes, logo e fotos dentro de `assets/`, para funcionarem em qualquer navegador.

## Prioridade 1 - Painel administrativo

Objetivo: dar autonomia para a Massari sem depender de alteração manual no código.

O painel deve permitir:

- abrir e fechar loja;
- pausar sabores;
- esconder produtos;
- alterar taxa de entrega;
- alterar raio de entrega;
- alterar horários;
- editar preços, descrições e fotos;
- reorganizar a ordem dos produtos;
- salvar tudo em banco de dados quando houver backend/provedor definido.

## Prioridade 2 - Adicionais

Adicionais aumentam ticket medio com pouca complexidade operacional.

Adicionais aprovados:

- Catupiry;
- Bacon;
- Cheddar;
- Azeitona.

## Prioridade 3 - Bebidas

Entram depois dos adicionais.

Motivo: aumentam ticket, mas nao sao o centro da experiencia da marca.

## Prioridade 4 - UX do carrinho

- Carrinho fixo em mobile;
- resumo mais compacto;
- aviso de entrega calculada;
- fluxo mais claro para finalizar no WhatsApp.

## Futuro

Quando o cardapio estiver estavel:

- pedir novamente;
- historico de pedidos;
- sugestao de combos;
- upsell antes de finalizar;
- cupom de retorno;
- avaliacao pos-venda;
- metricas de conversao;
- analytics por produto.

## Arquitetura

O codigo deve continuar simples, mas preparado para crescer.

Proxima melhoria tecnica recomendada:

- separar dados do cardapio em um arquivo proprio;
- separar configuracoes da loja em outro arquivo;
- manter a interface independente da origem dos dados;
- permitir trocar dados locais por painel ou banco futuramente sem refazer o visual.
