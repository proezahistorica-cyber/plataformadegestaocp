# Publicar na Vercel

Se `https://…vercel.app/login` mostra **404 NOT_FOUND** ou **DEPLOYMENT_NOT_FOUND**, a aplicação **ainda não foi implantada** (não é falha da página de login).

## 1. Ligar o GitHub

1. [vercel.com](https://vercel.com) → **Add New…** → **Project**.
2. Importar `proezahistorica-cyber/plataformadegestaocp`.
3. **Root Directory:** deixar vazio (raiz do repositório).
4. **Framework Preset:** Next.js (detetado automaticamente).
5. **Build Command:** `npm run build` (já em `vercel.json`).

## 2. Variáveis de ambiente (Production)

Copiar da configuração local (`.env.local`), **sem** commitar segredos:

| Variável | Notas |
|----------|--------|
| `ADMIN_USERNAME` | |
| `ADMIN_PASSWORD_HASH_B64` | Recomendado (hash Argon2 em Base64) |
| `AUTH_SECRET` | ≥ 32 caracteres |
| `CP_GESTAO_DEMO_MODE` | `false` |
| `CP_GESTAO_REQUIRE_2FA` | `true` |
| `WOOCOMMERCE_URL`, `WOOCOMMERCE_CONSUMER_KEY`, `WOOCOMMERCE_CONSUMER_SECRET` | |
| `WOOCOMMERCE_WEBHOOK_SECRET` | Se usar webhooks |
| `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` | JSON numa linha |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Chave privada: colar com `\n` literais ou usar JSON em `FIREBASE_SERVICE_ACCOUNT_CREDENTIALS` |

Depois de **Deploy**, o domínio deve responder `200` em `/login` e `/api/auth/status` com JSON `authConfigured`.

## 3. Verificar

- Vercel → projeto → **Deployments** → último deployment **Ready** (verde).
- Abrir **Visit** no deployment; o URL pode ser `*.vercel.app` diferente do que configurou no domínio.
- Em **Settings → Domains**, confirmar que `plataformadegestaocp.vercel.app` aponta para **Production**.

## 4. Login após deploy

- Se `authConfigured: false` em `/api/auth/status`, faltam variáveis de admin.
- Com `CP_GESTAO_REQUIRE_2FA=true`, na primeira sessão configure o QR em **Conta**.