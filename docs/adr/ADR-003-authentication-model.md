# ADR-003 — Modelo de autenticação

## Status

Aceita.

## Decisão

Supabase Auth gerenciará credenciais. `profiles` armazenará dados de usuário da aplicação,
e `store_admins` associará usuários às lojas e papéis administrativos.

`store_admins` representa o vínculo entre uma identidade autenticada e uma loja. O
vínculo utilizará chave primária composta `(store_id, user_id)`, pois não possui
identidade independente.

Papéis administrativos:

- `owner`: administração completa e gestão de acessos;
- `manager`: catálogo e operação;
- `editor`: catálogo;
- `viewer`: leitura administrativa.

Estados do vínculo:

- `active`: participa da autorização;
- `invited`: identidade convidada, ainda sem acesso operacional;
- `disabled`: vínculo preservado, mas sem acesso.

Somente vínculos `active` poderão autorizar operações. O papel e o estado serão
validados pelo banco, nunca apenas pela interface.

Toda autorização definitiva ocorrerá no banco de dados. A interface poderá ocultar ou
desabilitar ações para melhorar a experiência, mas nunca será considerada fonte de
autorização.

As políticas RLS são a implementação da autorização; os helpers apenas encapsulam
consultas reutilizáveis sobre identidade e vínculo.

Helpers reutilizáveis de autorização:

- responderão apenas perguntas sobre identidade, vínculo ativo e papel;
- utilizarão o usuário da sessão retornado por `auth.uid()`;
- não aceitarão um `user_id` arbitrário fornecido pelo cliente;
- ficarão no schema `private`;
- usarão `security definer` somente para consultar `store_admins` sem recursão de RLS;
- terão `search_path = ''` e referências totalmente qualificadas;
- não incorporarão regras específicas de catálogo, pedidos, mídia ou operação.

Políticas de exclusão:

- excluir a loja remove seus vínculos administrativos;
- excluir a identidade autenticada remove seus vínculos;
- excluir quem criou o vínculo preserva o registro e define `created_by` como nulo.

## Consequências

- clientes do cardápio público não precisarão de conta;
- cadastro público de administradores será desabilitado;
- autorização será verificada no banco;
- dados do perfil não serão adicionados ao schema interno do Auth.
- uma pessoa poderá administrar mais de uma loja;
- as funções de autorização consultarão vínculos ativos pelo `user_id`.
- verificações visuais do frontend sempre serão complementares às políticas RLS.
