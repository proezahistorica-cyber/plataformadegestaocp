# Autenticação sem base de dados (CP Gestão)

## Modelo

- **Uma conta** de administrador definida por variáveis de ambiente.
- **Palavra-passe** guardada apenas como hash **Argon2id** (`ADMIN_PASSWORD_HASH`).
- **Sessão** assinada (JWT HS256) em cookie **HttpOnly**; sem servidor de sessões nem Redis obrigatório.
- Compatível com **Vercel** (stateless).

## Variáveis

| Variável | Função |
|----------|--------|
| `ADMIN_USERNAME` | Nome de utilizador |
| `ADMIN_PASSWORD_HASH_B64` | Hash Argon2id em Base64 (`npm run hash-password`) |
| `AUTH_SECRET` | Segredo ≥ 32 caracteres para assinar JWT e cookies de tentativas |
| `SESSION_MAX_AGE_SECONDS` | Expiração da sessão (predef.: 8 h) |

## Proteções

- Comparação de utilizador em tempo constante.
- Verificação de hash sempre executada (mitiga timing de enumeração).
- Bloqueio após 5 falhas (cookie assinado + limite por IP na instância).
- Validação de origem no `POST /api/auth/login`.
- JWT com `iss`, `aud` e `jti` único por sessão.
- Em produção: cookie `__Host-cp_gestao_session` (Secure, Path=/).

## Modo demonstração

Com `CP_GESTAO_DEMO_MODE=true`, o botão demo envia `{ "demo": true }`. Não há palavra-passe embutida na aplicação.

## O que não fazemos

- Sem registo público.
- Sem palavras-passe em texto no código ou no browser.
- Sem base de dados de utilizadores.