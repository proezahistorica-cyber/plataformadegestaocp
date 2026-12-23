# Checklist de segurança e RGPD (CP Gestão)

## Acesso e autenticação

- [ ] `AUTH_SECRET` forte e único por ambiente
- [ ] Hash Argon2id para palavra-passe (`npm run hash-password`)
- [ ] Sem registo público
- [ ] Cookies HttpOnly, Secure (produção), SameSite
- [ ] Rate limit de login ativo
- [ ] Rotas e APIs protegidas por middleware/sessão

## WooCommerce

- [ ] Chave API com permissão **READ** apenas
- [ ] Código limitado a pedidos GET
- [ ] Webhooks com validação HMAC-SHA256
- [ ] Webhooks não desencadeiam escrita na loja

## Google Drive

- [ ] Conta de serviço só com leitura na pasta raiz
- [ ] Verificação de pertença do ficheiro à árvore autorizada
- [ ] Sem links públicos; imagens servidas via `/api/drive/file/[id]` autenticado

## Dados pessoais (RGPD)

- [ ] Minimização: mostrar apenas dados necessários à operação
- [ ] Sem cache offline persistente de encomendas/fotografias no navegador
- [ ] Logs sem dados sensíveis nem credenciais
- [ ] `robots: noindex` para evitar indexação pública
- [ ] Política de retenção definida pela organização (fora da app)
- [ ] Procedimento de revogação de credenciais documentado (SETUP.md)

## Infraestrutura

- [ ] Variáveis de segredo apenas no servidor (Vercel/local)
- [ ] HTTPS em produção
- [ ] CSP e cabeçalhos de segurança configurados
- [ ] Plano Vercel adequado ao uso comercial previsto